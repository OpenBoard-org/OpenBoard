/*
 * Copyright (C) 2015-2024 Département de l'Instruction Publique (DIP-SEM)
 *
 * This file is part of OpenBoard.
 *
 * OpenBoard is free software: you can redistribute it and/or modify
 * it under the terms of the GNU General Public License as published by
 * the Free Software Foundation, version 3 of the License,
 * with a specific linking exception for the OpenSSL project's
 * "OpenSSL" library (or with modified versions of it that use the
 * same license as the "OpenSSL" library).
 *
 * OpenBoard is distributed in the hope that it will be useful,
 * but WITHOUT ANY WARRANTY; without even the implied warranty of
 * MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE. See the
 * GNU General Public License for more details.
 *
 * You should have received a copy of the GNU General Public License
 * along with OpenBoard. If not, see <http://www.gnu.org/licenses/>.
 */


#include "UBDocument.h"

#include "adaptors/UBMetadataDcSubsetAdaptor.h"
#include "adaptors/UBThumbnailAdaptor.h"
#include "core/UBApplication.h"
#include "core/UBPersistenceManager.h"
#include "document/UBDocumentController.h"
#include "document/UBDocumentToc.h"
#include "domain/UBMediaAssetItem.h"
#include "frameworks/UBBackgroundLoader.h"
#include "gui/UBMainWindow.h"
#include "gui/UBThumbnail.h"
#include "gui/UBThumbnailScene.h"

QList<std::weak_ptr<UBDocument>> UBDocument::sDocuments;


UBDocument::UBDocument(std::shared_ptr<UBDocumentProxy> proxy)
    : mProxy(proxy)
{
}

UBDocument::~UBDocument()
{
    if (mSceneAssetLoader)
    {
        mSceneAssetLoader->abort();
        delete mSceneAssetLoader;
    }

    if (QFile::exists(mProxy->persistencePath()))
    {
        if (mSceneHeaderLoader)
        {
            assureHeaderLoaderFinished(false);
            delete mSceneHeaderLoader;
        }

        mToc->save();
        deleteUnreferencedAssets();
    }
    else if (mSceneHeaderLoader)
    {
        mSceneHeaderLoader->abort();
        delete mSceneHeaderLoader;
    }
}

std::shared_ptr<UBDocumentProxy> UBDocument::proxy() const
{
    return mProxy;
}

bool UBDocument::deletePages(QList<int> indexes, bool approve)
{
    if (indexes.isEmpty())
    {
        return true;
    }

    if (approve)
    {
        bool accepted{false};

        if (indexes.size() > 1)
        {
            accepted = UBApplication::mainWindow->yesNoQuestion(
                UBDocumentController::tr("Moving %1 pages of the document \"%2\" to trash")
                    .arg(QString::number(indexes.size()), mProxy->name()),
                UBDocumentController::tr("You are about to move %1 pages of the document \"%2\" to trash. Are you sure ?")
                    .arg(QString::number(indexes.size()), mProxy->name()),
                QPixmap(":/images/trash-document-page.png"));
        }
        else
        {
            accepted = UBApplication::mainWindow->yesNoQuestion(
                UBDocumentController::tr("Remove page %1").arg(indexes.at(0) + 1),
                UBDocumentController::tr("You are about to remove page %1 of the document \"%2\". Are you sure ?")
                    .arg(indexes.at(0) + 1)
                    .arg(mProxy->name()),
                QPixmap(":/images/trash-document-page.png"));
        }

        if (!accepted)
        {
            return false;
        }
    }

    // sort list, remove duplicates
    std::sort(indexes.begin(), indexes.end());
    indexes.erase(std::unique(indexes.begin(), indexes.end()), indexes.end());

    // check bounds
    if (indexes.first() < 0 || indexes.last() >= pageCount())
    {
        return false;
    }

    // decline attempt to remove all pages
    if (indexes.count() == pageCount())
    {
        // deleting all pages is blocked in the UI. Just log if it happens anyway
        qWarning() << "UBDocument::deletePages: declined attempt to remove all pages of a document";
        return false;
    }

    // copy to-be-deleted pages to trash document
    QString sourceName = mProxy->metaData(UBSettings::documentName).toString();
    auto trashDocProxy = UBPersistenceManager::persistenceManager()->createDocument(UBSettings::trashedDocumentGroupNamePrefix, sourceName, false);
    auto trashDocument = UBDocument::getDocument(trashDocProxy);
    int trashIndex = 0;
    QList<int> pageIds;

    for (auto index : indexes)
    {
        // a page is only deleted when it can be restored from the trash
        if (!copyPage(index, trashDocument, trashIndex++))
        {
            qWarning() << "UBDocument::deletePages: pages not deleted, page" << index << "could not be copied to the trash";

            // the trash document only holds copies of pages which stay in this document
            UBPersistenceManager::persistenceManager()->deleteDocument(trashDocProxy);
            return false;
        }

        pageIds << mToc->pageId(index);
    }

    // delete the scenes
    UBPersistenceManager::persistenceManager()->deleteDocumentScenes(mProxy, pageIds);
    assureHeaderLoaderFinished();

    for (int i = indexes.size() - 1; i >= 0; --i)
    {
        const auto index{indexes.at(i)};
        mToc->remove(index);
        thumbnailScene()->deleteThumbnail(index, false);
        emit UBPersistenceManager::persistenceManager()->documentSceneDeleted(this, index);
    }

    thumbnailScene()->renumberThumbnails(indexes.first());
    thumbnailScene()->arrangeThumbnails(indexes.first());
    mToc->save();
    return true;
}

bool UBDocument::duplicatePage(int index)
{
    if (copyPage(index, this, index + 1))
    {
        emit UBPersistenceManager::persistenceManager()->documentSceneDuplicated(this, index + 1);
        return true;
    }

    return false;
}

bool UBDocument::movePage(int fromIndex, int toIndex)
{
    if (mToc->isValidIndex(fromIndex) && mToc->isValidIndex(toIndex))
    {
        auto scene = getScene(fromIndex);

        if (scene && scene->isModified())
        {
            persistPage(scene, fromIndex);
        }

        assureHeaderLoaderFinished();
        thumbnailScene()->moveThumbnail(fromIndex, toIndex);
        mToc->move(fromIndex, toIndex);
        mToc->save();
        emit UBPersistenceManager::persistenceManager()->documentSceneMoved(this, fromIndex, toIndex);
        return true;
    }

    return false;
}

bool UBDocument::copyPage(int fromIndex, std::shared_ptr<UBDocument> to, int toIndex)
{
    return copyPage(fromIndex, to.get(), toIndex);
}

std::shared_ptr<UBGraphicsScene> UBDocument::createPage(int index, bool saveToc, bool cached, bool useUndoRedoStack, bool createThumbnail)
{
    // create a new TOC entry for the page
    assureHeaderLoaderFinished();
    auto pageId = mToc->insert(index);

    if (pageId < 0)
    {
        return nullptr;
    }

    auto scene = UBPersistenceManager::persistenceManager()->createDocumentSceneAt(mProxy, pageId, cached, useUndoRedoStack);
    mToc->setUuid(index, scene->uuid());
    mToc->setAssets(index, {});
    mToc->setPageSize(index, scene->nominalSize());

    if (saveToc)
    {
        mToc->save();
    }

    thumbnailScene()->insertThumbnail(index, false);

    if (createThumbnail)
    {
        mThumbnailScene->ensureThumbnail(index, scene.get());
    }

    return scene;
}

void UBDocument::persistPage(std::shared_ptr<UBGraphicsScene> scene, int index, bool isAutomaticBackup,
                             bool forceImmediateSaving, bool persistThumbnail, bool addToCache)
{
    const auto pageId = mToc->pageId(index);

    if (persistThumbnail)
    {
        const auto pixmap = UBThumbnailAdaptor::persistScene(this, scene, index);

        if (!pixmap.isNull())
        {
            thumbnailScene()->thumbnailAt(index)->setPixmap(pixmap);
        }
    }

    UBPersistenceManager::persistenceManager()->persistDocumentScene(mProxy, scene, pageId, isAutomaticBackup,
                                                                     forceImmediateSaving, addToCache);

    const auto assets = scene->relativeDependencies();

    if (assets != mToc->assets(index))
    {
        mToc->setAssets(index, assets);

        if (addToCache)
        {
            // when scene is cached it is also time to save the TOC
            mToc->save();
        }
    }
}

std::shared_ptr<UBGraphicsScene> UBDocument::loadScene(int index, bool cacheNeighboringScenes, bool cached)
{
    if (cacheNeighboringScenes)
    {
        auto persistenceManager = UBPersistenceManager::persistenceManager();

        if(index + 1 < pageCount())
        {
            persistenceManager->prepareSceneLoading(mProxy, mToc->pageId(index + 1));
        }

        if(index + 2 < pageCount())
        {
            persistenceManager->prepareSceneLoading(mProxy, mToc->pageId(index + 2));
        }

        if(index - 1 >= 0)
        {
            persistenceManager->prepareSceneLoading(mProxy, mToc->pageId(index - 1));
        }
    }

    return UBPersistenceManager::persistenceManager()->loadDocumentScene(mProxy, mToc->pageId(index), cached);
}

std::shared_ptr<UBGraphicsScene> UBDocument::getScene(int index)
{
    return UBPersistenceManager::persistenceManager()->getDocumentScene(mProxy, mToc->pageId(index));
}

QList<QString> UBDocument::pageRelativeDependencies(int index)
{
    if (mToc->hasAssetsEntry(index))
    {
        return mToc->assets(index);
    }

    auto scene = loadScene(index, false);

    if (scene)
    {
        const auto dependencies = scene->relativeDependencies();
        mToc->setAssets(index, dependencies);
        return dependencies;
    }

    return {};
}

QSize UBDocument::pageSize(int index) const
{
    return mToc->pageSize(index);
}

void UBDocument::setPageSize(int index, const QSize& pageSize, std::shared_ptr<UBGraphicsScene> scene)
{
    // inform scene
    if (!scene)
    {
        scene = loadScene(index, false, false);
    }

    scene->setNominalSize(pageSize);
    scene->setModified(true);
    persistPage(scene, index, false, true, false, false);

    // update TOC
    mToc->setPageSize(index, pageSize);

    // update thumbnail
    const auto pixmap = UBThumbnailAdaptor::persistScene(this, scene, index, true);
    thumbnailScene()->thumbnailAt(index)->setPixmap(pixmap);
    thumbnailScene()->arrangeThumbnails(index, index + 1);

    // update document timestamp and settgings
    QDateTime now = QDateTime::currentDateTime();
    mProxy->setMetaData(UBSettings::documentUpdatedAt, UBStringUtils::toUtcIsoDateTime(now));

    UBSettings::settings()->pageSize->set(pageSize);
}

void UBDocument::setPageSize(int index, const QSizeF& pageSize)
{
    setPageSize(index, QSize{qCeil(pageSize.width()), qCeil(pageSize.height())});
}

UBThumbnailScene* UBDocument::thumbnailScene(bool startLoader)
{
    if (!mThumbnailScene)
    {
        mThumbnailScene = std::unique_ptr<UBThumbnailScene>(new UBThumbnailScene(this));

        if (startLoader)
        {
            mThumbnailScene->createThumbnails();
        }
    }

    return mThumbnailScene.get();
}

UBDocumentToc* UBDocument::toc()
{
    if (!mToc)
    {
        mToc = new UBDocumentToc{mProxy->persistencePath()};
        const auto tocPresent = mToc->load();

        if (!tocPresent ||
                QVersionNumber::fromString(mProxy->metaData(UBSettings::documentVersion).toString()) <
                QVersionNumber::fromString(UBSettings::currentFileVersion))
        {
            scan(tocPresent);
            mToc->save();
        }

        // scan assets if missing
        for (int index = 0; index < pageCount(); ++index)
        {
            if (!mToc->hasAssetsEntry(index))
            {
                scanAssets();
                break;
            }
        }
    }

    return mToc;
}

int UBDocument::pageCount()
{
    return mToc->pageCount();
}

QString UBDocument::sceneFile(int index)
{
    if (index >= pageCount())
    {
        qWarning() << "Index " << index << "above ToC size " << pageCount();
        return "";
    }

    const auto filename = UBPersistenceManager::persistenceManager()->sceneFilenameForId(mToc->pageId(index));
    return mProxy->persistencePath() + filename;
}

QString UBDocument::thumbnailFile(int index)
{
    if (index >= pageCount())
    {
        qWarning() << "Index " << index << "above ToC size " << pageCount();
        return "";
    }

    const auto filename = UBPersistenceManager::persistenceManager()->thumbnailFilenameForId(mToc->pageId(index));
    return mProxy->persistencePath() + filename;
}

void UBDocument::sceneLoaded(UBGraphicsScene* scene, std::shared_ptr<void> handle)
{
    mLoaderHandles.erase(handle);

    if (scene)
    {
        const auto persistenceManager = UBPersistenceManager::persistenceManager();
        auto index = mToc->findUuid(scene->uuid());

        if (index >= 0)
        {
            const auto pageSize = mToc->pageSize(index);

            if (pageSize.isEmpty())
            {
                mToc->setPageSize(index, scene->nominalSize());
            }
            else if (pageSize != scene->nominalSize())
            {
                qWarning() << "Page size mismatch, index" << index << "toc:" << pageSize << "scene:" << scene->nominalSize();
                mToc->setPageSize(index, scene->nominalSize());
            }
        }

        if (index >= 0 && !mToc->hasAssetsEntry(index))
        {
            const auto mediaAssetItems = scene->mediaAssetItems();

            for (auto item : mediaAssetItems)
            {
                // Check the media asset UUIDs.
                // Convert it to a SHA-1 based UUIDv5 if needed. Copy the asset file in this case.
                QUuid assetUuid = item->mediaAssetUuid();

                if (assetUuid.version() != QUuid::Sha1)
                {
                    // lookup UUIDv5 in cache or create from content
                    const auto source = item->mediaAssets().at(0);
                    const auto sourcePath = mProxy->persistencePath() + "/" + source;

                    QUuid assetUuidV5;
                    bool needsCopy = false;

                    if (mUuidV5Map.contains(assetUuid))
                    {
                        assetUuidV5 = mUuidV5Map.value(assetUuid);
                    }
                    else
                    {
                        assetUuidV5 = UBMediaAssetItem::createMediaAssetUuid(sourcePath);
                        mUuidV5Map[assetUuid] = assetUuidV5;
                        needsCopy = true;
                    }

                    auto target = source;
                    target.replace(assetUuid.toString(QUuid::WithoutBraces), assetUuidV5.toString(QUuid::WithoutBraces));

                    // copy assets
                    if (needsCopy)
                    {
                        persistenceManager->copyAsset(mProxy, source, target);
                    }

                    item->setMediaAsset(mProxy->persistencePath(), target);
                    scene->setModified(true);
                }
            }

            mToc->setAssets(index, scene->relativeDependencies());
        }

        if (scene->isModified())
        {
            persistenceManager->persistDocumentScene(mProxy, scene->shared_from_this(), mToc->pageId(index));
        }

        // generate and load thumbnail from scene if not already existing and loaded
        thumbnailScene()->ensureThumbnail(index, scene);
    }

    // prepare next scene
    if (mSceneAssetLoader)
    {
        // The document may be deleted before the timer fires, e.g. when it was only created to
        // receive this scene. Capture the loader instead: the timer is cancelled with it.
        QTimer::singleShot(5, mSceneAssetLoader, [loader = mSceneAssetLoader](){
            loader->resultProcessed();
        });
    }
}

void UBDocument::scanAssets()
{
    assureHeaderLoaderFinished();

    // create a list of page IDs and paths of pages without asset info for background loading
    QList<std::pair<int, QString>> paths;
    const auto persistenceManager = UBPersistenceManager::persistenceManager();
    persistenceManager->waitForAllSaved();

    for (int index = 0; index < pageCount(); ++index)
    {
        if (!mToc->hasAssetsEntry(index))
        {
            int pageId = mToc->pageId(index);
            paths.append({pageId, mProxy->persistencePath() + persistenceManager->sceneFilenameForId(pageId)});
        }
    }

    if (!paths.empty())
    {
        qDebug() << "Scan" << paths.count() << "scenes for assets";
        // load scenes for scanning
        mSceneAssetLoader = new UBBackgroundLoader{UBBackgroundLoader::ByteArray};

        QObject::connect(mSceneAssetLoader, &UBBackgroundLoader::resultAvailable, mSceneAssetLoader, [this](int pageId, const QVariant& data){
            UBApplication::showMessage(UBDocumentController::tr("Scanning page %1 of %2").arg(pageId).arg(pageCount()), true);

            if (pageId >= 0 && !data.isNull())
            {
                auto scene = UBPersistenceManager::persistenceManager()->getDocumentScene(mProxy, pageId);

                if (scene)
                {
                    sceneLoaded(scene.get(), nullptr);
                    return;
                }

                const auto handle = UBPersistenceManager::persistenceManager()->prepareSceneLoading(mProxy, pageId, data.toByteArray(), false);

                if (handle)
                {
                    // loading started, keep handle until finished
                    mLoaderHandles.insert(handle);
                    return;
                }
            }

            // page deleted or already in cache, loading not necessary
            mSceneAssetLoader->resultProcessed();
        });

        QObject::connect(mSceneAssetLoader, &UBBackgroundLoader::finished, mSceneAssetLoader, [this](){
            qDebug() << "Asset scan completed";
            mSceneAssetLoader->deleteLater();
            mSceneAssetLoader = nullptr;
        });

        QObject::connect(mSceneAssetLoader, &QObject::destroyed, [](){
            // loader either completed or aborted
            UBApplication::showMessage(UBDocumentController::tr("Scan terminated"));
        });

        // the scene files saved in the background were written by waitForAllSaved() above
        mSceneAssetLoader->load(paths);
    }
}

/**
 * @brief Get document for proxy.
 *
 * Retrieves UBDocument instance for a document proxy from the list of known instances.
 * If the UBDocument object does not exist, then a new one is created and added to the list.
 * At the same time expired instances are removed from the list.
 *
 * @note If UBDocument instances should be cached, then you have to make sure that a shared
 * pointer to the instance is kept somewhere. Not-referenced instances are automatically
 * deleted.
 *
 * @param proxy The document proxy of the document.
 * @return Not-null shared pointer to the UBDocument instance related to the document proxy
 * or nullptr if (and only if) proxy is nullptr.
 */
std::shared_ptr<UBDocument> UBDocument::getDocument(std::shared_ptr<UBDocumentProxy> proxy)
{
    if (!proxy)
    {
        return nullptr;
    }

    auto document = findDocument(proxy);

    if (!document)
    {
        document = std::shared_ptr<UBDocument>(new UBDocument(proxy));
        document->toc();  // load and initialize TOC
        sDocuments << document;
    }

    return document;
}

void UBDocument::scan(bool tocPresent)
{
    QApplication::setOverrideCursor(QCursor(Qt::WaitCursor));

    // scan through the pages starting from the smallest number and counting up.
    const QStringList pages = UBPersistenceManager::persistenceManager()->pageFiles(mProxy->persistencePath());
    mProxy->setPagesNotFound(pages.isEmpty());

    if (pages.isEmpty())
    {
        // The page files may be out of reach only for a moment, e.g. on a network share: change
        // nothing, so that the document is scanned again when it is loaded the next time.
        qWarning() << "No pages found - " << mProxy->persistencePath();
        QApplication::restoreOverrideCursor();
        return;
    }

    // create a list of page IDs and paths for background loading
    QList<std::pair<int, QString>> paths;

    for (const auto& page : pages)
    {
        int pageId = page.mid(4, page.length() - 8).toInt();
        paths.append({pageId, mProxy->persistencePath() + "/" + page});
    }

    static QRegularExpression matchPageSize{"ub:nominal-size=\"(\\d+)x(\\d+)\""};

    if (tocPresent)
    {
        // we have a TOC, but the document was last modified by an earlier version of OpenBoard
        // necessary to verify all scene UUIDs and update TOC accordingly

        // create a set of all scene UUIDs in the TOC
        QSet<QUuid> tocSceneUuids;

        for (int i = 0; i < pageCount(); ++i)
        {
            tocSceneUuids.insert(mToc->uuid(i));
        }

        // load the first 400 bytes of each file in background, enough to get version, UUID and size
        mSceneHeaderLoader = new UBBackgroundLoader{UBBackgroundLoader::ByteArray};
        int pageProcessed = -1;
        int currentPage = 0;
        const auto currentVersion = QVersionNumber::fromString(UBSettings::currentFileVersion);

        // catching by reference is ok as we make sure that the sceneHeaderLoader is deleted before we leave this function
        QObject::connect(mSceneHeaderLoader, &UBBackgroundLoader::resultAvailable, mSceneHeaderLoader, [&](int id, const QVariant& data){
            UBApplication::showMessage(UBDocumentController::tr("Scanning page %1 of %2").arg(++currentPage).arg(pages.count()), true);
            const auto uuid = UBSvgSubsetAdaptor::sceneUuid(data.toByteArray());

            // Check whether the tocSceneUuids already contains this scene.
            // If yes, locate and update the TOC entry
            if (tocSceneUuids.contains(uuid))
            {
                const int index = mToc->findUuid(uuid);

                if (index >= 0)
                {
                    pageProcessed = index;
                    tocSceneUuids.remove(uuid);

                    // invalidate assets if scene was modified by an earlier version
                    if (UBSvgSubsetAdaptor::sceneVersion(data.toByteArray()) < currentVersion)
                    {
                        mToc->unsetAssets(index);
                    }
                }
            }
            else
            {
                // add the file name and thumbnail file name to the TOC after the last processed TOC entry
                qDebug() << "scan: insert scene" << id << "at offset" << pageProcessed;
                ++pageProcessed;
                mToc->insert(pageProcessed);
                mToc->setUuid(pageProcessed, uuid);
                mToc->setPageId(pageProcessed, id);
            }

            const auto match = matchPageSize.match(data.toByteArray());

            if (match.lastCapturedIndex() == 2)
            {
                const QSize pageSize{match.captured(1).toInt(), match.captured(2).toInt()};
                mToc->setPageSize(pageProcessed, pageSize);
            }

            mSceneHeaderLoader->resultProcessed();
        });

        QObject::connect(mSceneHeaderLoader, &UBBackgroundLoader::finished, mSceneHeaderLoader, [&](){
            // When finished, remove all scenes still in tocSceneUuids from the TOC.
            // Those scenes might have been deleted using a previous version of OpenBoard.
            for (const auto uuid : tocSceneUuids)
            {
                qDebug() << "scan: removing scene from TOC" << uuid;
                mToc->remove(mToc->findUuid(uuid));
            }

            UBApplication::showMessage(UBDocumentController::tr("Scan completed"));
            mSceneHeaderLoader->deleteLater();
            mSceneHeaderLoader = nullptr;
            mToc->save();
        });

        mSceneHeaderLoader->load(paths, 400);
        assureHeaderLoaderFinished();
    }
    else if (!paths.empty())
    {
        QList<int> ids;

        for (const auto path : paths)
        {
            ids << path.first;
        }

        // start reading the UUIDs in background, but make sure it is completed when the UBDocument is deleted
        mSceneHeaderLoader = new UBBackgroundLoader{UBBackgroundLoader::ByteArray};
        mSceneHeaderLoader->setKeepAlive(shared_from_this());

        QObject::connect(mSceneHeaderLoader, &UBBackgroundLoader::resultAvailable, mSceneHeaderLoader, [this, ids](int id, const QVariant& data){
            const auto index = ids.indexOf(id);
            const auto uuid = UBSvgSubsetAdaptor::sceneUuid(data.toByteArray());
            mToc->setUuid(index, uuid);

            const auto match = matchPageSize.match(data.toByteArray());

            if (match.lastCapturedIndex() == 2)
            {
                const QSize pageSize{match.captured(1).toInt(), match.captured(2).toInt()};
                mToc->setPageSize(index, pageSize);
            }

            mSceneHeaderLoader->resultProcessed();
        });

        QObject::connect(mSceneHeaderLoader, &UBBackgroundLoader::finished, mSceneHeaderLoader, [this](){
            mSceneHeaderLoader->deleteLater();
            mSceneHeaderLoader = nullptr;
            mToc->save();
        });

        mSceneHeaderLoader->load(paths, 400);

        // set the page ID for the pages
        for (int index = 0; index < pages.count(); ++index)
        {
            mToc->setPageId(index, paths.at(index).first);
        }
    }

    // now we have updated the document version
    mProxy->setMetaData(UBSettings::documentVersion, UBSettings::currentFileVersion);
    UBMetadataDcSubsetAdaptor::persist(mProxy);

    UBApplication::showMessage(UBDocumentController::tr("Scan completed"));

    QApplication::restoreOverrideCursor();
}

bool UBDocument::copyPage(int fromIndex, UBDocument* to, int toIndex)
{
    // toIndex == pageCount() appends the page
    if (mToc->isValidIndex(fromIndex) && toIndex >= 0 && toIndex <= to->pageCount())
    {
        const auto dependencies = pageRelativeDependencies(fromIndex);

        // copy scene
        to->assureHeaderLoaderFinished();
        const auto pageId = to->mToc->insert(toIndex);
        const auto uuid = UBPersistenceManager::persistenceManager()->copyDocumentScene(mProxy, mToc->pageId(fromIndex), to->proxy(), pageId, dependencies);

        if (uuid.isNull())
        {
            to->mToc->remove(toIndex);
            return false;
        }

        // update target TOC
        to->mToc->setUuid(toIndex, uuid);
        to->mToc->setAssets(toIndex, dependencies);
        to->mToc->setPageSize(toIndex, mToc->pageSize(fromIndex));
        to->mToc->save();

        // add thumbnail
        to->thumbnailScene()->insertThumbnail(toIndex);
        return true;
    }

    return false;
}

void UBDocument::deleteUnreferencedAssets()
{
    if (pageCount() == 0 || mProxy->pagesNotFound())
    {
        // the pages were not found, so the referenced media assets are not known
        return;
    }

    // Go through the TOC and create a set of all referenced media assets.
    QSet<QString> referencedMediaAssets;

    for (int index = 0; index < pageCount(); ++index)
    {
        if (!mToc->hasAssetsEntry(index))
        {
            // no cleanup with incomplete asset information
            return;
        }

        const auto assets = mToc->assets(index);

        for (const auto& asset : assets)
        {
            referencedMediaAssets << asset;
        }
    }

    // Cleanup unused media assets
    UBPersistenceManager::persistenceManager()->cleanupMediaAssets(mProxy, referencedMediaAssets);
}

void UBDocument::assureHeaderLoaderFinished(bool visualFeedback)
{
    if (mSceneHeaderLoader)
    {
        if (visualFeedback)
        {
            UBApplication::setOverrideCursor(Qt::WaitCursor);
            UBApplication::showMessage(UBDocumentController::tr("Wait for the document scan to finish"), true);
        }

        while (mSceneHeaderLoader)
        {
            QApplication::processEvents(QEventLoop::AllEvents, 100);
        }

        if (visualFeedback)
        {
            UBApplication::showMessage(UBDocumentController::tr("Document scan finished"));
            UBApplication::restoreOverrideCursor();
        }
    }
}

std::shared_ptr<UBDocument> UBDocument::findDocument(std::shared_ptr<UBDocumentProxy> proxy)
{
    if (!proxy)
    {
        return nullptr;
    }

    for (int i = 0; i < sDocuments.size();)
    {
        const auto document = sDocuments.at(i).lock();

        if (!document)
        {
            // weak pointer expired, clean up list
            sDocuments.removeAt(i);
        }
        else if (document->mProxy == proxy)
        {
            // document found
            return document;
        }
        else
        {
            // check next list entry
            ++i;
        }
    }

    return nullptr;
}
