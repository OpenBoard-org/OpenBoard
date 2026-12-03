/****************************************************************************
**
** Copyright (C) 2016 The Qt Company Ltd.
** Contact: https://www.qt.io/licensing/
**
** This file is part of the examples of the Qt Toolkit.
**
** $QT_BEGIN_LICENSE:BSD$
** Commercial License Usage
** Licensees holding valid commercial Qt licenses may use this file in
** accordance with the commercial license agreement provided with the
** Software or, alternatively, in accordance with the terms contained in
** a written agreement between you and The Qt Company. For licensing terms
** and conditions see https://www.qt.io/terms-conditions. For further
** information use the contact form at https://www.qt.io/contact-us.
**
** BSD License Usage
** Alternatively, you may use this file under the terms of the BSD license
** as follows:
**
** "Redistribution and use in source and binary forms, with or without
** modification, are permitted provided that the following conditions are
** met:
**   * Redistributions of source code must retain the above copyright
**     notice, this list of conditions and the following disclaimer.
**   * Redistributions in binary form must reproduce the above copyright
**     notice, this list of conditions and the following disclaimer in
**     the documentation and/or other materials provided with the
**     distribution.
**   * Neither the name of The Qt Company Ltd nor the names of its
**     contributors may be used to endorse or promote products derived
**     from this software without specific prior written permission.
**
**
** THIS SOFTWARE IS PROVIDED BY THE COPYRIGHT HOLDERS AND CONTRIBUTORS
** "AS IS" AND ANY EXPRESS OR IMPLIED WARRANTIES, INCLUDING, BUT NOT
** LIMITED TO, THE IMPLIED WARRANTIES OF MERCHANTABILITY AND FITNESS FOR
** A PARTICULAR PURPOSE ARE DISCLAIMED. IN NO EVENT SHALL THE COPYRIGHT
** OWNER OR CONTRIBUTORS BE LIABLE FOR ANY DIRECT, INDIRECT, INCIDENTAL,
** SPECIAL, EXEMPLARY, OR CONSEQUENTIAL DAMAGES (INCLUDING, BUT NOT
** LIMITED TO, PROCUREMENT OF SUBSTITUTE GOODS OR SERVICES; LOSS OF USE,
** DATA, OR PROFITS; OR BUSINESS INTERRUPTION) HOWEVER CAUSED AND ON ANY
** THEORY OF LIABILITY, WHETHER IN CONTRACT, STRICT LIABILITY, OR TORT
** (INCLUDING NEGLIGENCE OR OTHERWISE) ARISING IN ANY WAY OUT OF THE USE
** OF THIS SOFTWARE, EVEN IF ADVISED OF THE POSSIBILITY OF SUCH DAMAGE."
**
** $QT_END_LICENSE$
**
****************************************************************************/

#include "ui_certificateerrordialog.h"
#include "ui_passworddialog.h"
#include "webpage.h"
#include <QAuthenticator>
#include <QDir>
#include <QFileDialog>
#include <QFileInfo>
#include <QMessageBox>
#include <QMimeDatabase>
#include <QStandardPaths>
#include <QStyle>
#include <QWebEngineCertificateError>

#include "core/UBApplication.h"
#include "core/UBSettings.h"
#include "gui/UBMainWindow.h"
#include "web/UBWebController.h"

WebPage::WebPage(QWebEngineProfile *profile, QObject *parent)
    : QWebEnginePage(profile, parent)
{
    connect(this, &QWebEnginePage::authenticationRequired, this, &WebPage::handleAuthenticationRequired);
#if (QT_VERSION >= QT_VERSION_CHECK(6, 8, 0))
    connect(this, &QWebEnginePage::permissionRequested, this, &WebPage::handlePermissionRequested);
#else
    connect(this, &QWebEnginePage::featurePermissionRequested, this, &WebPage::handleFeaturePermissionRequested);
#endif
    connect(this, &QWebEnginePage::proxyAuthenticationRequired, this, &WebPage::handleProxyAuthenticationRequired);
    connect(this, &QWebEnginePage::registerProtocolHandlerRequested, this, &WebPage::handleRegisterProtocolHandlerRequested);
#if !defined(QT_NO_SSL) || QTWEBENGINEWIDGETS_VERSION >= QT_VERSION_CHECK(5, 12, 0)
    connect(this, &QWebEnginePage::selectClientCertificate, this, &WebPage::handleSelectClientCertificate);
#endif
#if (QTWEBENGINEWIDGETS_VERSION >= QT_VERSION_CHECK(6, 0, 0))
    connect(this, &QWebEnginePage::certificateError, this, &WebPage::handleCertificateError);
#endif
    connect(this, &QWebEnginePage::recommendedStateChanged, this, [this](QWebEnginePage::LifecycleState state){
        if (isVisible())
        {
            // keep active while visible
            state = QWebEnginePage::LifecycleState::Active;
        }

        if (state ==  QWebEnginePage::LifecycleState::Discarded)
        {
            // minimum state is Frozen
            state =  QWebEnginePage::LifecycleState::Frozen;
        }

        if (state != lifecycleState())
        {
            setLifecycleState(state);
        }
    });
}

// Returns the file dialog filter showing the files a page accepts, given as
// file extensions (".html") and MIME types ("text/html"). The filter is empty,
// which shows every file, when the page accepts any file or a type without
// known glob patterns, such as "image/*" or "application/octet-stream".
static QString acceptedFilesFilter(const QStringList& acceptedMimeTypes)
{
    const QMimeDatabase mimeDatabase;
    QStringList patterns;

    for (const QString& accepted : acceptedMimeTypes)
    {
        const QString entry = accepted.trimmed();

        if (entry.isEmpty())
        {
            continue;
        }

        if (entry.startsWith('.'))
        {
            // A malformed extension could break the Qt filter syntax: show all files instead.
            if (entry.size() == 1 || entry.contains(';') || entry.contains(' ')
                || entry.contains('(') || entry.contains(')')
                || entry.contains('*') || entry.contains('/') || entry.contains('\\'))
            {
                return QString();
            }

            patterns << "*" + entry;
            continue;
        }

        const QMimeType mimeType = mimeDatabase.mimeTypeForName(entry);

        if (!mimeType.isValid())
        {
            return QString();
        }

        const QStringList globs = mimeType.globPatterns();

        if (globs.isEmpty())
        {
            return QString();
        }

        patterns << globs;
    }

    if (patterns.isEmpty())
    {
        return QString();
    }

    patterns.removeDuplicates();

    // The second filter lets the user reach a file with an unusual extension.
    return patterns.join(' ') + ";;*";
}

QStringList WebPage::chooseFiles(FileSelectionMode mode, const QStringList& oldFiles,
                                 const QStringList& acceptedMimeTypes)
{
    // The default dialog is a child of the web view. The view of a widget is
    // embedded in the scene of the board, and so would be the dialog: too
    // small to be used, while the application waits for its answer.
    QWidget* mainWindow = UBApplication::mainWindow ? UBApplication::mainWindow->centralWidget() : nullptr;

    // Like the import of documents, start in the folder of the last import.
    QString startPath = oldFiles.isEmpty() ? QString() : oldFiles.first();

    if (startPath.isEmpty() || !QFileInfo::exists(startPath))
    {
        startPath = UBSettings::settings()->lastImportFilePath->get().toString();
    }

    if (startPath.isEmpty() || !QFileInfo::exists(startPath))
    {
        startPath = QStandardPaths::writableLocation(QStandardPaths::DocumentsLocation);
    }

    if (startPath.isEmpty() || !QFileInfo::exists(startPath))
    {
        startPath = QStandardPaths::writableLocation(QStandardPaths::HomeLocation);
    }

    const QString filter = acceptedFilesFilter(acceptedMimeTypes);
    QStringList files;

    switch (mode)
    {
    case FileSelectOpen:
    {
        const QString file = QFileDialog::getOpenFileName(mainWindow, QString(), startPath, filter);

        if (!file.isEmpty())
        {
            files << file;
        }
        break;
    }

    case FileSelectOpenMultiple:
        files = QFileDialog::getOpenFileNames(mainWindow, QString(), startPath, filter);
        break;

#if (QTWEBENGINEWIDGETS_VERSION >= QT_VERSION_CHECK(6, 2, 0))
    case FileSelectUploadFolder:
    {
        const QFileInfo startInfo(startPath);
        const QString startDir = startInfo.isFile() ? startInfo.absolutePath() : startPath;
        const QString folder = QFileDialog::getExistingDirectory(mainWindow, QString(), startDir);

        if (!folder.isEmpty())
        {
            files << folder;
        }
        break;
    }
#endif

#if (QTWEBENGINEWIDGETS_VERSION >= QT_VERSION_CHECK(6, 3, 0))
    case FileSelectSave:
    {
        QString saveStartPath = startPath;

        if (!oldFiles.isEmpty() && !QFileInfo::exists(oldFiles.first()))
        {
            const QString suggestedName = QFileInfo(oldFiles.first()).fileName();

            if (!suggestedName.isEmpty())
            {
                const QFileInfo startInfo(startPath);
                const QString startDir = startInfo.isFile() ? startInfo.absolutePath() : startPath;
                saveStartPath = QDir(startDir).filePath(suggestedName);
            }
        }

        const QString file = QFileDialog::getSaveFileName(mainWindow, QString(), saveStartPath, filter);

        if (!file.isEmpty())
        {
            files << file;
        }
        break;
    }
#endif

    default:
        return QWebEnginePage::chooseFiles(mode, oldFiles, acceptedMimeTypes);
    }

    if (!files.isEmpty())
    {
        const QFileInfo chosen(files.first());
        const QString folder = chosen.isDir() ? chosen.absoluteFilePath() : chosen.absolutePath();
        UBSettings::settings()->lastImportFilePath->set(QVariant(folder));
    }

    return files;
}

#if (QTWEBENGINEWIDGETS_VERSION >= QT_VERSION_CHECK(6, 0, 0))
void WebPage::handleCertificateError(QWebEngineCertificateError error)
{
    QWidget *mainWindow = UBApplication::mainWindow->centralWidget(); //view()->window();
    if (error.isOverridable()) {
        QDialog dialog(mainWindow);
        dialog.setModal(true);
        dialog.setWindowFlags(dialog.windowFlags() & ~Qt::WindowContextHelpButtonHint);
        Ui::CertificateErrorDialog certificateDialog;
        certificateDialog.setupUi(&dialog);
        certificateDialog.m_iconLabel->setText(QString());
        QIcon icon(mainWindow->style()->standardIcon(QStyle::SP_MessageBoxWarning, 0, mainWindow));
        certificateDialog.m_iconLabel->setPixmap(icon.pixmap(32, 32));
        certificateDialog.m_errorLabel->setText(error.description());
        dialog.setWindowTitle(tr("Certificate Error"));

        if (dialog.exec() == QDialog::Accepted) {
            error.acceptCertificate();
        } else {
            error.rejectCertificate();
        }
    }

    QMessageBox::critical(mainWindow, tr("Certificate Error"), error.description());
    error.rejectCertificate();
}
#else
bool WebPage::certificateError(const QWebEngineCertificateError &error)
{
    QWidget *mainWindow = UBApplication::mainWindow->centralWidget(); //view()->window();
    if (error.isOverridable()) {
        QDialog dialog(mainWindow);
        dialog.setModal(true);
        dialog.setWindowFlags(dialog.windowFlags() & ~Qt::WindowContextHelpButtonHint);
        Ui::CertificateErrorDialog certificateDialog;
        certificateDialog.setupUi(&dialog);
        certificateDialog.m_iconLabel->setText(QString());
        QIcon icon(mainWindow->style()->standardIcon(QStyle::SP_MessageBoxWarning, 0, mainWindow));
        certificateDialog.m_iconLabel->setPixmap(icon.pixmap(32, 32));
        certificateDialog.m_errorLabel->setText(error.errorDescription());
        dialog.setWindowTitle(tr("Certificate Error"));
        return dialog.exec() == QDialog::Accepted;
    }

    QMessageBox::critical(mainWindow, tr("Certificate Error"), error.errorDescription());
    return false;
}
#endif

void WebPage::handleAuthenticationRequired(const QUrl &requestUrl, QAuthenticator *auth)
{
    QWidget *mainWindow = UBApplication::mainWindow->centralWidget(); // view()->window();
    QDialog dialog(mainWindow);
    dialog.setModal(true);
    dialog.setWindowFlags(dialog.windowFlags() & ~Qt::WindowContextHelpButtonHint);

    Ui::PasswordDialog passwordDialog;
    passwordDialog.setupUi(&dialog);

    passwordDialog.m_iconLabel->setText(QString());
    QIcon icon(mainWindow->style()->standardIcon(QStyle::SP_MessageBoxQuestion, 0, mainWindow));
    passwordDialog.m_iconLabel->setPixmap(icon.pixmap(32, 32));

    QString introMessage(tr("Enter username and password for \"%1\" at %2")
                         .arg(auth->realm()).arg(requestUrl.toString().toHtmlEscaped()));
    passwordDialog.m_infoLabel->setText(introMessage);
    passwordDialog.m_infoLabel->setWordWrap(true);

    if (dialog.exec() == QDialog::Accepted) {
        auth->setUser(passwordDialog.m_userNameLineEdit->text());
        auth->setPassword(passwordDialog.m_passwordLineEdit->text());
    } else {
        // Set authenticator null if dialog is cancelled
        *auth = QAuthenticator();
    }
}

#if (QT_VERSION >= QT_VERSION_CHECK(6, 8, 0))
inline QString questionForFeature(QWebEnginePermission::PermissionType permissionType)
{
    switch (permissionType) {
    case QWebEnginePermission::PermissionType::MediaAudioCapture:
        return WebPage::tr("Allow %1 to access your microphone?");
    case QWebEnginePermission::PermissionType::MediaVideoCapture:
        return WebPage::tr("Allow %1 to access your webcam?");
    case QWebEnginePermission::PermissionType::MediaAudioVideoCapture:
        return WebPage::tr("Allow %1 to access your microphone and webcam?");
    case QWebEnginePermission::PermissionType::DesktopVideoCapture:
        return WebPage::tr("Allow %1 to capture video of your desktop?");
    case QWebEnginePermission::PermissionType::DesktopAudioVideoCapture:
        return WebPage::tr("Allow %1 to capture audio and video of your desktop?");
    case QWebEnginePermission::PermissionType::MouseLock:
        return WebPage::tr("Allow %1 to lock your mouse cursor?");
    case QWebEnginePermission::PermissionType::Geolocation:
        return WebPage::tr("Allow %1 to access your location information?");
    case QWebEnginePermission::PermissionType::Notifications:
        return QString();
    }
    return QString();
}
#else
inline QString questionForFeature(QWebEnginePage::Feature feature)
{
    switch (feature) {
    case QWebEnginePage::Geolocation:
        return WebPage::tr("Allow %1 to access your location information?");
    case QWebEnginePage::MediaAudioCapture:
        return WebPage::tr("Allow %1 to access your microphone?");
    case QWebEnginePage::MediaVideoCapture:
        return WebPage::tr("Allow %1 to access your webcam?");
    case QWebEnginePage::MediaAudioVideoCapture:
        return WebPage::tr("Allow %1 to access your microphone and webcam?");
    case QWebEnginePage::MouseLock:
        return WebPage::tr("Allow %1 to lock your mouse cursor?");
    case QWebEnginePage::DesktopVideoCapture:
        return WebPage::tr("Allow %1 to capture video of your desktop?");
    case QWebEnginePage::DesktopAudioVideoCapture:
        return WebPage::tr("Allow %1 to capture audio and video of your desktop?");
    case QWebEnginePage::Notifications:
        return QString();
    }
    return QString();
}
#endif

#if (QT_VERSION >= QT_VERSION_CHECK(6, 8, 0))
void WebPage::handlePermissionRequested(QWebEnginePermission permission)
{
    if (permission.state() == QWebEnginePermission::State::Ask)
    {
        QString title = tr("Permission Request");
        QString question = questionForFeature(permission.permissionType()).arg(permission.origin().host());

        if (!question.isEmpty() && QMessageBox::question(UBApplication::mainWindow->centralWidget(), title, question) == QMessageBox::Yes)
            permission.grant();
        else
            permission.deny();
    }
}
#else
void WebPage::handleFeaturePermissionRequested(const QUrl &securityOrigin, Feature feature)
{
    PermissionPolicy policy = UBApplication::webController->hasFeaturePermission(securityOrigin, feature);

    if (policy == PermissionUnknown)
    {
        QString title = tr("Permission Request");
        QString question = questionForFeature(feature).arg(securityOrigin.host());

        if (!question.isEmpty() && QMessageBox::question(UBApplication::mainWindow->centralWidget(), title, question) == QMessageBox::Yes)
            policy = PermissionGrantedByUser;
        else
            policy = PermissionDeniedByUser;

        UBApplication::webController->setFeaturePermission(securityOrigin, feature, policy);
    }

    setFeaturePermission(securityOrigin, feature, policy);
}
#endif

void WebPage::handleProxyAuthenticationRequired(const QUrl &, QAuthenticator *auth, const QString &proxyHost)
{
    QWidget *mainWindow = UBApplication::mainWindow->centralWidget(); //view()->window();
    QDialog dialog(mainWindow);
    dialog.setModal(true);
    dialog.setWindowFlags(dialog.windowFlags() & ~Qt::WindowContextHelpButtonHint);

    Ui::PasswordDialog passwordDialog;
    passwordDialog.setupUi(&dialog);

    passwordDialog.m_iconLabel->setText(QString());
    QIcon icon(mainWindow->style()->standardIcon(QStyle::SP_MessageBoxQuestion, 0, mainWindow));
    passwordDialog.m_iconLabel->setPixmap(icon.pixmap(32, 32));

    QString introMessage = tr("Connect to proxy \"%1\" using:");
    introMessage = introMessage.arg(proxyHost.toHtmlEscaped());
    passwordDialog.m_infoLabel->setText(introMessage);
    passwordDialog.m_infoLabel->setWordWrap(true);

    if (dialog.exec() == QDialog::Accepted) {
        auth->setUser(passwordDialog.m_userNameLineEdit->text());
        auth->setPassword(passwordDialog.m_passwordLineEdit->text());
    } else {
        // Set authenticator null if dialog is cancelled
        *auth = QAuthenticator();
    }
}

//! [registerProtocolHandlerRequested]
void WebPage::handleRegisterProtocolHandlerRequested(QWebEngineRegisterProtocolHandlerRequest request)
{
    auto answer = QMessageBox::question(
        UBApplication::mainWindow->centralWidget(), //view()->window(),
        tr("Permission Request"),
        tr("Allow %1 to open all %2 links?")
        .arg(request.origin().host())
        .arg(request.scheme()));
    if (answer == QMessageBox::Yes)
        request.accept();
    else
        request.reject();
}
//! [registerProtocolHandlerRequested]

#if !defined(QT_NO_SSL) || QTWEBENGINEWIDGETS_VERSION >= QT_VERSION_CHECK(5, 12, 0)
void WebPage::handleSelectClientCertificate(QWebEngineClientCertificateSelection selection)
{
    // Just select one.
    selection.select(selection.certificates().at(0));
}
#endif
