/*
 * Copyright (C) 2015-2022 Département de l'Instruction Publique (DIP-SEM)
 *
 * Copyright (C) 2013 Open Education Foundation
 *
 * Copyright (C) 2010-2013 Groupement d'Intérêt Public pour
 * l'Education Numérique en Afrique (GIP ENA)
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



#include "UBWebEngineView.h"

#include <QAction>
#include <QContextMenuEvent>
#include <QMainWindow>
#include <QMenu>

#include "core/UBApplication.h"
#include "core/UBApplicationController.h"
#include "core/UBDisplayManager.h"

#include "web/simplebrowser/webpage.h"

UBWebEngineView::UBWebEngineView(QWidget *parent) : QWebEngineView(parent)
  , mInspectorWindow(nullptr)
{

}

UBWebEngineView::~UBWebEngineView()
{
    closeInspector();
}

bool UBWebEngineView::showWebPage(const QUrl& url, const QRect& area)
{
    const QRect clampedArea = area.intersected(rect());

    if (clampedArea.isEmpty())
    {
        return false;
    }

    if (!mWebPageView)
    {
        // The web page is the main frame of its own view, so it is displayed
        // even if it refuses to be embedded in a frame of this view.
        mWebPageView = new UBWebEngineView(this);
        mWebPageView->setAcceptDrops(acceptDrops());
        mWebPageView->setPage(new WebPage(page()->profile(), mWebPageView));
    }

    setWebPageArea(clampedArea);
    mWebPageView->load(url);
    mWebPageView->show();
    mWebPageView->raise();
    return true;
}

bool UBWebEngineView::setWebPageArea(const QRect& area)
{
    if (!mWebPageView)
    {
        return false;
    }

    const QRect clampedArea = area.intersected(rect());

    if (clampedArea.isEmpty())
    {
        return false;
    }

    // Keep the distances to the borders of this view when it is resized.
    mWebPageMargins = QMargins(clampedArea.left(), clampedArea.top(),
                               rect().right() - clampedArea.right(),
                               rect().bottom() - clampedArea.bottom());

    mWebPageView->setGeometry(clampedArea);
    return true;
}

void UBWebEngineView::hideWebPage()
{
    if (mWebPageView)
    {
        // Delete the view rather than hiding it, so that its page stops running.
        // Hide immediately so a subsequent showWebPage() does not overlap it.
        mWebPageView->closeInspector();
        mWebPageView->hide();
        mWebPageView->deleteLater();
        mWebPageView = nullptr;
    }
}

void UBWebEngineView::inspectPage()
{
    if (mInspectorWindow)
    {
        mInspectorWindow->activateWindow();
    }
    else
    {
        QRect controlGeometry = UBApplication::displayManager->screenGeometry(ScreenRole::Control);
        QRect inspectorGeometry(controlGeometry.left() + 50, controlGeometry.top() + 50, controlGeometry.width() / 2, controlGeometry.height() / 2);

        mInspectorWindow = new QMainWindow();
        mInspectorWindow->setAttribute(Qt::WA_DeleteOnClose, true);
        mInspectorWindow->setFocusPolicy(Qt::ClickFocus);

        QWebEngineView *inspector = new QWebEngineView();
        mInspectorWindow->setCentralWidget(inspector);
        mInspectorWindow->setGeometry(inspectorGeometry);
        mInspectorWindow->show();

        page()->setDevToolsPage(inspector->page());

        connect(mInspectorWindow, &QObject::destroyed, this, [this](){
            page()->setDevToolsPage(nullptr);
            mInspectorWindow = nullptr;
        });
    }
}

void UBWebEngineView::closeInspector()
{
    if (mWebPageView)
    {
        mWebPageView->closeInspector();
    }

    if (mInspectorWindow)
    {
        page()->setDevToolsPage(nullptr);
        // the window is deleted later: its handler of destroyed() must not
        // reset an inspector opened in the meantime
        mInspectorWindow->disconnect(this);
        mInspectorWindow->close();
        mInspectorWindow->deleteLater();
        mInspectorWindow = nullptr;
    }
}

void UBWebEngineView::contextMenuEvent(QContextMenuEvent *event)
{
#if (QT_VERSION >= QT_VERSION_CHECK(6, 0, 0))
    QMenu *menu = createStandardContextMenu();
#else
    QMenu *menu = page()->createStandardContextMenu();
#endif

    // suppress actions requiring a new window
    const QList<QWebEnginePage::WebAction> suppressed = {
        QWebEnginePage::OpenLinkInNewWindow,
        QWebEnginePage::OpenLinkInNewTab,
        QWebEnginePage::OpenLinkInNewBackgroundTab,
        QWebEnginePage::InspectElement,
        QWebEnginePage::ViewSource
    };

    for (QWebEnginePage::WebAction action : suppressed) {
        menu->removeAction(page()->action(action));
    }

    // add web inspector action
    QAction *action = new QAction(menu);
    action->setText(tr("Open Web Inspector"));
    connect(action, &QAction::triggered, this, [this]() { inspectPage(); });

    menu->addSeparator();
    menu->addAction(action);

    // set background style
    QPalette palette = menu->palette();
    palette.setBrush(QPalette::Window, QBrush(Qt::white));
    menu->setPalette(palette);
    menu->setBackgroundRole(QPalette::Window);
    menu->setAutoFillBackground(true);

    menu->popup(event->globalPos());
}

QWebEngineView *UBWebEngineView::createWindow(QWebEnginePage::WebWindowType type)
{
    switch (type)
    {
    case QWebEnginePage::WebBrowserWindow:
        break;

    case QWebEnginePage::WebBrowserTab: {
        // create a throwaway view to get the URL
        // its page must use the profile of this page to adopt the new window
        QWebEngineView* view = new QWebEngineView();
        view->setPage(new QWebEnginePage(page()->profile(), view));

        // delete the throwaway view also when no address comes: this view is
        // destroyed, or the new window closes or fails to load
        connect(this, &QObject::destroyed, view, &QObject::deleteLater);
        connect(view->page(), &QWebEnginePage::windowCloseRequested, view, &QObject::deleteLater);
        connect(view, &QWebEngineView::loadFinished, view, [view](bool ok) {
            if (!ok)
            {
                view->deleteLater();
            }
        });

        connect(view, &QWebEngineView::urlChanged, this, [this,view](const QUrl& url){
            // a window opened blank must not empty this view before its address is known
            if (url.isEmpty() || url.scheme() == QLatin1String("about"))
            {
                return;
            }

            // load URL in current view and delete temporary view
            view->disconnect(this);
            view->stop();
            load(url);
            view->deleteLater();
        });

        return view;
    }

    case QWebEnginePage::WebDialog:
    case QWebEnginePage::WebBrowserBackgroundTab:
        break;
    }

    return nullptr;
}

void UBWebEngineView::resizeEvent(QResizeEvent* event)
{
    QWebEngineView::resizeEvent(event);

    if (mWebPageView)
    {
        const QRect area = rect().marginsRemoved(mWebPageMargins);

        if (area.isValid())
        {
            mWebPageView->setGeometry(area);
        }
        else
        {
            mWebPageView->setGeometry(QRect(area.topLeft(), QSize(0, 0)));
        }
    }
}
