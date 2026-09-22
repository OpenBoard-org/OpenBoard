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




#include <QtGui>
#include "frameworks/UBPlatformUtils.h"
#include "frameworks/UBFileSystemUtils.h"

#ifdef KDSINGLEAPPLICATION
#include <kdsingleapplication-qt6/kdsingleapplication.h>
#endif

#include "UBApplication.h"
#include "UBSettings.h"
#ifdef QT_DEBUG
#include "UBWidgetInspector.h"
#endif

/* Uncomment this for memory leaks detection */
/*
#if defined(WIN32) && defined(_DEBUG)
     #define _CRTDBG_MAP_ALLOC
     #include <stdlib.h>
     #include <crtdbg.h>
     #define DEBUG_NEW new( _NORMAL_BLOCK, __FILE__, __LINE__ )
     #define new DEBUG_NEW
#endif
*/

// Lines of OpenBoard.log emitted before its location is known: before the arguments are read
// (-v), or before the data directory is decided (configuration files read, configured data
// directory checked, user asked). They are written as soon as the log file is known.
static QStringList sPendingLogLines;
static const int maxPendingLogLines = 1000;

void ub_message_output(QtMsgType type, const QMessageLogContext& context, const QString& msg) {
    static QMutex mutex;
    QMutexLocker locker(&mutex);

    // We must temporarily remove the handler to avoid the infinite recursion of
    // ub_message_output -> qt_message_output -> ub_message_output -> qt_message_output ...
    QtMessageHandler previousHandler = qInstallMessageHandler(0);

#if defined(QT_NO_DEBUG)
    // Suppress qDebug output in release builds
    if (type != QtDebugMsg)
    {
        qt_message_output(type, context, msg);
    }

#else
    // Default output in debug builds
    qt_message_output(type, context, msg);
#endif

    const QString line = QDateTime::currentDateTime().toString(Qt::ISODateWithMs) + "      " + msg;
    UBApplication* app = UBApplication::app();

    if (!app || !app->isVerbosityKnown() || !UBSettings::isDataDirectoryKnown())
    {
        // userDataDirectory() is not called here: it may check the configured path, or log itself
        if (sPendingLogLines.size() < maxPendingLogLines)
        {
            sPendingLogLines << line;
        }
    }
    else if (app->isVerbose())
    {
        QString logFileNamePath = UBSettings::userDataDirectory() + "/log/"+ qApp->applicationName() + ".log";
        QFile logFile(logFileNamePath);

        if (logFile.exists() && logFile.size() > 10000000)
            logFile.remove();

        if (logFile.open(QIODevice::Append | QIODevice::Text)) {
            QTextStream out(&logFile);

            for (const QString& pendingLine : std::as_const(sPendingLogLines))
            {
                out << pendingLine << "\n";
            }

            out << line << "\n";
            logFile.close();
            sPendingLogLines.clear();
        }
        else if (sPendingLogLines.size() < maxPendingLogLines)
        {
            // log directory not created yet, or location not available: written with a later line
            sPendingLogLines << line;
        }
    }
    else
    {
        sPendingLogLines.clear();
    }

    qInstallMessageHandler(previousHandler);
}

int main(int argc, char *argv[])
{
#ifdef Q_OS_LINUX
    #if (QT_VERSION >= QT_VERSION_CHECK(6, 4, 2))
        qputenv("QT_MEDIA_BACKEND", "ffmpeg");
    #endif
#endif

    // Uncomment next section to have memory leaks information
    // tracing in VC++ debug mode under Windows
/*
#if defined(_MSC_VER) && defined(_DEBUG)
    _CrtSetDbgFlag ( _CRTDBG_ALLOC_MEM_DF | _CRTDBG_LEAK_CHECK_DF );
#endif
*/

    // QT_NO_GLIB=1 is set by default on Linux, and prevents media playback
    if (qEnvironmentVariableIsSet("QT_NO_GLIB"))
        qunsetenv("QT_NO_GLIB");

    Q_INIT_RESOURCE(OpenBoard);

    qInstallMessageHandler(ub_message_output);

    bool hasProcessFlag = false;

    for (int i = 1; i < argc; ++i)
    {
        QString arg = QString::fromLocal8Bit(argv[i]);

        if (arg == "--single-process" || arg == "--process-per-site")
         {
             hasProcessFlag = true;
             break;
         }
    }

    std::vector<const char*> argv_vector(argv, argv + argc);

    /*
    * https://stackoverflow.com/questions/43372267/how-to-append-a-value-to-the-array-of-command-line-arguments
    */
    if (!hasProcessFlag)
    {
        // add --process-per-site flag
        argv_vector.push_back("--process-per-site");
        argv_vector.push_back(nullptr);
        argv = const_cast<char**>(argv_vector.data());
        argc++;
    }

    UBApplication app("OpenBoard", argc, argv);

#ifdef QT_DEBUG
    app.installEventFilter(new UBWidgetInspector(&app));
#endif

    QStringList args = app.arguments();

    QString dumpPath = UBSettings::userDataDirectory() + "/log";
    QDir logDir(dumpPath);
    if (!logDir.exists())
        logDir.mkdir(dumpPath);

    QString fileToOpen;

    if (args.size() > 2) {
        // On Windows/Linux first argument is the file that has been double clicked.
        // On Mac OSX we use FileOpen QEvent to manage opening file in current instance. So we will never
        // have file to open as a parameter on OSX.

        // loop through arguments and skip flags (starting with '-')
        for (int i = 1; i < args.size(); ++i)
        {
            QFile f(args[i]);

            if (f.exists()) {
                fileToOpen = args[i];
                break;
            }
        }
    }

    int result = 0;
#ifdef KDSINGLEAPPLICATION
    KDSingleApplication kdsa;
    if (kdsa.isPrimaryInstance())
    {
        qDebug() << "file name argument" << fileToOpen;
        QObject::connect(&kdsa, &KDSingleApplication::messageReceived,
                         &app, &UBApplication::handleOpenMessage);
        result = app.exec(fileToOpen);
    }
    else
    {
        return kdsa.sendMessageWithTimeout(fileToOpen.toUtf8(), 1000000);
    }
#else
    if (app.isPrimary())
    {
        qDebug() << "file name argument" << fileToOpen;
        result = app.exec(fileToOpen);
    }
    else
    {
        if (app.sendMessage(UBSettings::appPingMessage.toUtf8(), 20000))
        {
            app.sendMessage(fileToOpen.toUtf8(), 1000000);
            return 0;
        }
    }
#endif // KDSINGLEAPPLICATION

    app.cleanup();

    qDebug() << "application is quitting";

    return result;
}
