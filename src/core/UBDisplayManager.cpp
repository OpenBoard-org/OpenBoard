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

#include "UBDisplayManager.h"

#include <QCursor>
#include <QEventLoop>
#include <QTimer>
#include <QWidget>
#include <QWindow>

#include "frameworks/UBPlatformUtils.h"

#include "core/UBApplication.h"
#include "core/UBSettings.h"

#include "board/UBBoardView.h"
#include "board/UBBoardController.h"

#include "gui/UBBlackoutWidget.h"

#include "ui_blackoutWidget.h"

#include "core/memcheck.h"

UBDisplayManager::UBDisplayManager(QObject *parent)
    : QObject(parent)
{
    mUseMultiScreen = UBSettings::settings()->appUseMultiscreen->get().toBool();

    mScreenConfigurationChangeTimer.setSingleShot(true);
    mScreenConfigurationChangeTimer.setInterval(3000);
    connect(&mScreenConfigurationChangeTimer, &QTimer::timeout, this, &UBDisplayManager::applyScreenConfiguration);

    mScreenPositionTimer.setSingleShot(true);
    mScreenPositionTimer.setInterval(100);
    connect(&mScreenPositionTimer, &QTimer::timeout,
            this, &UBDisplayManager::positionScreens);

    initScreenIndexes();

    for (QScreen* screen : QGuiApplication::screens())
    {
        monitorScreenGeometry(screen);
    }

    connect(qApp, &QGuiApplication::screenAdded, this, &UBDisplayManager::addOrRemoveScreen);
    connect(qApp, &QGuiApplication::screenRemoved, this, &UBDisplayManager::addOrRemoveScreen);
    connect(qApp, &QGuiApplication::primaryScreenChanged, this, &UBDisplayManager::addOrRemoveScreen);

    connect(UBSettings::settings()->appScreenList, &UBSetting::changed, this, &UBDisplayManager::adjustScreens);
}

UBDisplayManager::~UBDisplayManager()
{
    // NOOP
}

bool UBDisplayManager::initScreenIndexes()
{
    mScreensByRole.clear();
    QScreen* primaryScreen = QGuiApplication::primaryScreen();
    QList<QScreen*> screens = primaryScreen->virtualSiblings();

    // make sure primary screen is first element and therefore never dropped
    screens.insert(0, primaryScreen);

    // drop screens which duplicate another screen, i.e. have same geometry
    for (int i = 1; i < screens.size(); )
    {
        QRect iGeomentry = screens[i]->geometry();
        bool removed = false;

        for (int j = 0; j < i; ++j)
        {
            QRect jGeometry = screens[j]->geometry();

            if (iGeomentry.contains(jGeometry) || jGeometry.contains(iGeomentry))
            {
                screens.removeAt(i);
                removed = true;
                break;
            }
        }

        if (!removed)
        {
            ++i;
        }
    }

    if (screens != mAvailableScreens || mAvailableScreensOutdated)
    {
        qDebug() << "availableScreens" << screens;
        mAvailableScreens = screens;
        mAvailableScreensOutdated = false;
        createScreenLabels();
        emit availableScreenCountChanged(screens.count());
        return true;
    }

    /*
     * Emitting availableScreenCountChanged updated the screen configuration
     * in the UBPreferencesManager, so we now get the screen list valid for
     * the new monitor configuration.
     */

    return false;
}

void UBDisplayManager::createScreenLabels()
{
    if (!mLabelParent)
    {
        // don't create screen labels before parent is known
        return;
    }

    qDeleteAll(mScreenLabels);
    mScreenLabels.clear();

    const static QSize labelSize{300, 150};
    const auto screens = availableScreens();
    int screenIndex = 1;
    QFont font;
    font.setPointSize(48);

    for (QScreen* screen : screens)
    {
        QString index = QString::number(screenIndex);

        QPushButton* button = new QPushButton{mLabelParent};
        button->setWindowFlag(Qt::FramelessWindowHint, true);
        button->setWindowFlag(Qt::WindowStaysOnTopHint, true);
        button->setWindowFlag(Qt::BypassWindowManagerHint, true);
        button->setWindowFlag(Qt::Window, true);
        button->setWindowFlag(Qt::WindowDoesNotAcceptFocus, true);
        button->setAttribute(Qt::WA_ShowWithoutActivating, true);

        button->setProperty("screenIndex", index);
#ifdef QT_DEBUG
        button->setText(index + "(" + screen->name() + ")");
#else
        button->setText(index);
#endif
        button->setFont(font);
        button->move(screen->geometry().topLeft());
        button->setMinimumSize(labelSize);
        button->setCursor(Qt::PointingHandCursor);

        connect(button, &QPushButton::pressed, this, [this](){
            QPushButton* button = dynamic_cast<QPushButton*>(sender());

            if (button)
            {
                QString screenIndex = button->property("screenIndex").toString();
                emit screenLabelPressed(screenIndex);
            }
        });

        mScreenLabels << button;
        ++screenIndex;
    }
}

// Find the screen the main window should open on: the one where the user
// is currently working.
//
// On X11, Windows and macOS, the platform reports the true global cursor
// position, so QCursor::pos() gives the screen under the mouse directly.
//
// On Wayland, a client cannot query the global cursor position before it
// has received a pointer event on one of its own surfaces (QCursor::pos()
// just returns a stale/default value at startup). Instead, a throwaway
// transparent 1x1 window is shown and the compositor's placement of it is
// read back, since compositors place new windows on the active output.
QScreen* UBDisplayManager::cursorOrStartupScreen() const
{
    if (UBPlatformUtils::sessionType() != UBPlatformUtils::WAYLAND)
    {
        return QGuiApplication::screenAt(QCursor::pos());
    }

    // The probe must be a QWidget, not a bare QWindow: a Wayland surface is
    // only mapped by the compositor once a buffer is committed to it, and a
    // plain QWindow has no backing store, so it would never be placed at
    // all. A widget commits a real (transparent, 1x1) buffer.
    QWidget probeWindow(nullptr, Qt::FramelessWindowHint | Qt::WindowStaysOnTopHint);
    probeWindow.setAttribute(Qt::WA_TranslucentBackground);
    probeWindow.setAttribute(Qt::WA_ShowWithoutActivating);
    probeWindow.resize(1, 1);
    probeWindow.show();

    QWindow* probeHandle = probeWindow.windowHandle();
    QScreen* probeScreen = nullptr;

    if (probeHandle)
    {
        // QWindow::screen() right after show() only reflects Qt's default
        // assignment derived from the window's initial geometry, not the
        // compositor's actual placement, which arrives asynchronously via
        // wl_surface.enter (screenChanged) once the surface is mapped. So
        // wait until the surface is actually exposed (plus a small grace
        // period for the enter event), or a timeout.
        QEventLoop waitForPlacementLoop;
        QObject::connect(probeHandle, &QWindow::screenChanged, &waitForPlacementLoop, &QEventLoop::quit);

        QTimer pollExposedTimer;
        QObject::connect(&pollExposedTimer, &QTimer::timeout, &waitForPlacementLoop,
                         [&waitForPlacementLoop, &pollExposedTimer, probeHandle]() {
            if (probeHandle->isExposed())
            {
                pollExposedTimer.stop();
                QTimer::singleShot(50, &waitForPlacementLoop, &QEventLoop::quit);
            }
        });
        pollExposedTimer.start(10);

        QTimer::singleShot(1000, &waitForPlacementLoop, &QEventLoop::quit);
        waitForPlacementLoop.exec();

        probeScreen = probeHandle->screen();
    }

    probeWindow.hide();

    return probeScreen;
}

void UBDisplayManager::initScreensByRole()
{
    // before clear(): on Wayland the lookup runs a nested event loop
    if (!mStartupScreenResolved)
    {
        mStartupScreen = cursorOrStartupScreen();
        mStartupScreenResolved = true;
    }

    mScreensByRole.clear();
    bool swapScreens = UBSettings::settings()->swapControlAndDisplayScreens->get().toBool();

    // Open the main window on the screen under the mouse cursor at startup
    // rather than always on the primary screen. Only reorder the screens
    // used for role assignment here; mAvailableScreens itself keeps the
    // system order, so the screen numbers shown in the preferences stay
    // stable regardless of where the cursor happens to be.
    QList<QScreen*> orderedScreens = mAvailableScreens;
    int cursorScreenIndex = orderedScreens.indexOf(mStartupScreen);

    if (cursorScreenIndex > 0)
    {
        orderedScreens.move(cursorScreenIndex, 0);
    }

    mScreensByRole[ScreenRole::Control] = orderedScreens[0];

    if (orderedScreens.count() > 1)
    {
        QScreen* controlScreen = orderedScreens[0];
        QScreen* displayScreen = orderedScreens[1];

        if (swapScreens)
        {
            std::swap(controlScreen, displayScreen);
        }

        mScreensByRole[ScreenRole::Control] = controlScreen;

        mScreensByRole[ScreenRole::Display] = displayScreen;

        ScreenRole role(ScreenRole::Previous1);

        for (int i = 2; i < orderedScreens.count(); ++i)
        {
            mScreensByRole[role++] = orderedScreens[i];
        }
    }

    // Desktop screen is same as Control screen
    mScreensByRole[ScreenRole::Desktop] = mScreensByRole[ScreenRole::Control];
}


void UBDisplayManager::assignRoles()
{
    if (mAvailableScreens.isEmpty())
    {
        // all screens were destroyed, wait for the delayed reconfiguration
        return;
    }

    QVariant appScreenList = UBSettings::settings()->appScreenList->get();
    QStringList screenList = appScreenList.toStringList();
    qDebug() << "assignRoles using screen list" << screenList;

    // disable screen labels of screens in list
    disableScreenLabels(screenList);

    if (!appScreenList.isValid())
    {
        // no entry in configuration files
        // "old" configuration mode
        initScreensByRole();
    }
    else
    {
        mScreensByRole.clear();
        // converting an empty entry to a QStringList creates a list with one empty QString
        if (appScreenList.toStringList().isEmpty() || appScreenList.toStringList().at(0).isEmpty())
        {
            screenList.clear();

            // explicitly stored an empty list, take all available screens
            for (int index = 1; index <= mAvailableScreens.count(); ++index)
            {
                screenList << QString::number(index);
            }
        }

        // "new" configuration mode using list of screen indexes
        // convert to index list and check: are all numbers in range?
        QList<int> indexList;

        for (QString& entry : screenList)
        {
            int index = entry.toInt();

            if (index < 1 || index > mAvailableScreens.size())
            {
                qDebug() << "Warning: Screen index out of range, skipped:" << index;
            }
            else
            {
                indexList << index - 1;
            }
        }

        // configure control screen, by default use primary screen
        QScreen* controlScreen = mAvailableScreens[0];

        if (!indexList.empty() && mAvailableScreens[indexList[0]])
        {
            controlScreen = mAvailableScreens[indexList[0]];
        }

        mScreensByRole[ScreenRole::Control] = controlScreen;

        // configure display screen
        if (mUseMultiScreen && indexList.count() > 1)
        {
            QScreen* displayScreen = mAvailableScreens[indexList[1]];

            if (displayScreen)
            {
                mScreensByRole[ScreenRole::Display] = displayScreen;
            }
        }

        // configure previous screens
        ScreenRole role = ScreenRole::Previous1;

        for (int i = 2; i < indexList.count(); ++i)
        {
            QScreen* previousScreen = mAvailableScreens[indexList[i]];

            if (previousScreen)
            {
                mScreensByRole[role++] = previousScreen;
            }
        }

        // Desktop screen is same as Control screen
        mScreensByRole[ScreenRole::Desktop] = mScreensByRole[ScreenRole::Control];
    }

    emit screenRolesAssigned();
}

int UBDisplayManager::numScreens()
{
    return mAvailableScreens.count();
}


int UBDisplayManager::numPreviousViews()
{
    int previousViews = 0;

    for (ScreenRole role = ScreenRole::Previous1; role <= ScreenRole::Previous5; ++role)
    {
        if (screen(role))
        {
            ++previousViews;
        }
    }

    return previousViews;
}


void UBDisplayManager::setControlWidget(QWidget* pControlWidget)
{
    if (pControlWidget)
    {
        mWidgetsByRole[ScreenRole::Control] = pControlWidget;
    }
}

void UBDisplayManager::setDesktopWidget(QWidget* pDesktopWidget )
{
    if (pDesktopWidget)
    {
        mWidgetsByRole[ScreenRole::Desktop] = pDesktopWidget;
    }
}

void UBDisplayManager::setDisplayWidget(QWidget* pDisplayWidget)
{
    if (pDisplayWidget && pDisplayWidget != widget((ScreenRole::Display)))
    {
        if (widget(ScreenRole::Display))
        {
            widget(ScreenRole::Display)->hide();
            pDisplayWidget->setGeometry(widget(ScreenRole::Display)->geometry());
            pDisplayWidget->setWindowFlags(widget(ScreenRole::Display)->windowFlags());
        }

        mWidgetsByRole[ScreenRole::Display] = pDisplayWidget;

        if (screen(ScreenRole::Display))
        {
            pDisplayWidget->setGeometry(screen(ScreenRole::Display)->geometry());
            UBPlatformUtils::showFullScreen(pDisplayWidget);
        }
    }
}


void UBDisplayManager::setPreviousDisplaysWidgets(QList<UBBoardView*> pPreviousViews)
{
    ScreenRole role(ScreenRole::Previous1);

    for (int i = 0; i < pPreviousViews.size(); ++i)
    {
        mWidgetsByRole[role++] = pPreviousViews[i];
    }
}

QWidget* UBDisplayManager::widget(ScreenRole role) const
{
    return mWidgetsByRole.value(role);
}

QScreen* UBDisplayManager::screen(ScreenRole role) const
{
    return mScreensByRole.value(role);
}

QList<QScreen *> UBDisplayManager::availableScreens() const
{
    return mAvailableScreens;
}

void UBDisplayManager::adjustScreens()
{
    assignRoles();

    if (UBPlatformUtils::sessionType() == UBPlatformUtils::SessionType::WAYLAND)
    {
        auto controlWidget = widget(ScreenRole::Control);

        // hide windows for repositioning
        if (controlWidget && hasControl())
        {
            if (controlWidget->isVisible())
            {
                for (auto widget : mWidgetsByRole)
                {
                    if (widget)
                    {
                        widget->hide();
                    }
                }
            }

            // Several role/settings updates can occur during one GNOME display
            // transition. Restart one timer instead of mixing immediate and
            // delayed fullscreen requests while Mutter is still updating them.
            mScreenPositionTimer.start();
            return;
        }
    }

    positionScreens();
}

void UBDisplayManager::setScreenLabelParent(QWidget* labelParent)
{
    mLabelParent = labelParent;
    createScreenLabels();
}

QStringList UBDisplayManager::availableScreenIndexes()
{
    QStringList screenIndexes;

    for (const auto label : mScreenLabels)
    {
        screenIndexes << label->property("screenIndex").toString();
    }

    return screenIndexes;
}

void UBDisplayManager::positionScreens()
{
    // static event filter object
    static class : public QObject {
    public:
        virtual bool eventFilter(QObject* watched, QEvent* event) override
        {
            return event->type() == QEvent::Resize || QObject::eventFilter(watched, event);
        }
    } resizeEventFilter;

    qDebug() << "positionScreens";
    if (widget(ScreenRole::Desktop) && hasControl())
    {
        widget(ScreenRole::Desktop)->hide();
        widget(ScreenRole::Desktop)->setGeometry(screen(ScreenRole::Control)->geometry());
    }

    if (widget(ScreenRole::Control) && hasControl())
    {
        QWidget* controlWidget = widget(ScreenRole::Control);

        QRect geometry = screenGeometry(ScreenRole::Control);

        if (UBSettings::settings()->appRunInWindow->get().toBool())
        {
            if (controlWidget->property("isInitialized").toBool())
            {
                // reuse previous size and relative position
                QRect previousGeometry = controlWidget->geometry();
                QScreen* previousScreen = QGuiApplication::screenAt(previousGeometry.topLeft());

                if (previousScreen)
                {
                    QRect previousScreenGeometry = QGuiApplication::screenAt(previousGeometry.topLeft())->geometry();
                    QPoint offset = previousGeometry.topLeft() - previousScreenGeometry.topLeft();
                    geometry.setSize(previousGeometry.size());
                    geometry.moveTo(geometry.topLeft() + offset);

                    // make sure widget fits to screen
                    geometry = screenGeometry(ScreenRole::Control).intersected(geometry);
                }
            }
            else
            {
                // calculate an initial geometry for window mode
                geometry.setSize(geometry.size() - QSize(150, 150));
                geometry.translate(50, 50);
                controlWidget->setProperty("isInitialized", true);
            }
        }

        // Sometimes moving control screen to the left won't operate...
        // found out that resetting the geometry solves theses cases better than "showNormal() workaround"
        // however there are cases when "showNormal()" is required to update control screen position, so doing both
        controlWidget->showNormal();

        // suppress resize events while resetting geometry
        UBApplication::boardController->controlView()->installEventFilter(&resizeEventFilter);
        controlWidget->setGeometry(QRect());
        UBApplication::boardController->controlView()->removeEventFilter(&resizeEventFilter);

        qDebug() << "control geometry" << geometry;
        controlWidget->setGeometry(geometry);
        // with Qt6, setGeometry has not the desired effect so we additionally use move and resize
        controlWidget->move(geometry.topLeft());
        controlWidget->resize(geometry.size());
        UBPlatformUtils::showFullScreen(controlWidget);
    }

    if (widget(ScreenRole::Display) && hasDisplay() && mUseMultiScreen)
    {
        qDebug() << "display geometry" << screenGeometry(ScreenRole::Display);
        widget(ScreenRole::Display)->showNormal();
        widget(ScreenRole::Display)->setGeometry(screenGeometry(ScreenRole::Display));
        UBPlatformUtils::showFullScreen(widget(ScreenRole::Display));
    }
    else if (widget(ScreenRole::Display))
    {
        widget(ScreenRole::Display)->hide();
    }

    for (ScreenRole role = ScreenRole::Previous1; role <= ScreenRole::Previous5; ++role)
    {
        if (widget(role))
        {
            if (screen(role) && mUseMultiScreen)
            {
                QWidget* previous = widget(role);
                qDebug() << "previous display geometry" << screenGeometry(role);
                previous->showNormal();
                previous->setGeometry(screenGeometry(role));
                UBPlatformUtils::showFullScreen(previous);
            }
            else
            {
                widget(role)->hide();
            }
        }
    }

    if (widget(ScreenRole::Control) && hasControl())
    {
        widget(ScreenRole::Control)->activateWindow();
    }

    emit screenLayoutChanged();
}


void UBDisplayManager::blackout()
{
    for (auto& screen : mScreensByRole)
    {
        if (!screen)
        {
            // screen was removed, roles are not yet reassigned
            continue;
        }

        UBBlackoutWidget* blackoutWidget = new UBBlackoutWidget(); //deleted in UBDisplayManager::unBlackout
        Ui::BlackoutWidget* blackoutUi = new Ui::BlackoutWidget();
        blackoutUi->setupUi(blackoutWidget);

        connect(blackoutUi->iconButton, SIGNAL(pressed()), blackoutWidget, SLOT(doActivity()));
        connect(blackoutWidget, SIGNAL(activity()), this, SLOT(unBlackout()));

        // display Uniboard logo on main screen
        bool isControlScreen = screen == mScreensByRole[ScreenRole::Control];
        blackoutUi->iconButton->setVisible(isControlScreen);
        blackoutUi->labelClickToReturn->setVisible(isControlScreen);

        blackoutWidget->setGeometry(screen->geometry());

        mBlackoutWidgets << blackoutWidget;
        mBlackoutUiList << blackoutUi;
    }

    UBPlatformUtils::fadeDisplayOut();

    for (UBBlackoutWidget* blackoutWidget : std::as_const(mBlackoutWidgets))
    {
        UBPlatformUtils::showFullScreen(blackoutWidget);
    }
}

void UBDisplayManager::unBlackout()
{
    while (!mBlackoutWidgets.isEmpty())
    {
        // the widget is also destroyed thanks to its Qt::WA_DeleteOnClose attribute
        mBlackoutWidgets.takeFirst()->close();
    }

    qDeleteAll(mBlackoutUiList);
    mBlackoutUiList.clear();

    UBPlatformUtils::fadeDisplayIn();

    UBApplication::boardController->freezeW3CWidgets(false);
}

void UBDisplayManager::showScreenLabels(bool show)
{
    if (mScreenLabels.empty() || mScreenLabels.first().isNull() || mScreenLabels.first()->isVisible() == show)
    {
        return;
    }

    if (show)
    {
        for (auto label : mScreenLabels)
        {
            if (label)
            {
                label->showNormal();
            }
        }
    }
    else
    {
        for (const auto &label : mScreenLabels)
        {
            if (label && label->rect().contains(QCursor::pos()))
            {
                // do not hide labels when triggered by a click on one of them
                return;
            }
        }

        for (auto label : mScreenLabels)
        {
            if (label)
            {
                label->hide();
            }
        }
    }
}

void UBDisplayManager::disableScreenLabels(QStringList screenList)
{
    for (auto label : mScreenLabels)
    {
        if (label)
        {
            const auto screenIndex = label->property("screenIndex").toString();
            label->setDisabled(screenList.contains(screenIndex));
        }
    }
}

void UBDisplayManager::addOrRemoveScreen(QScreen *screen)
{
    mScreenAddedOrRemoved = true;

    if (QGuiApplication::screens().contains(screen))
    {
        monitorScreenGeometry(screen);
    }

    // Rebuild roles only after the compositor has finished the whole transition.
    // Doing it here could emit a settings change and position windows immediately,
    // before the delayed stable configuration is available.
    mScreenConfigurationChangeTimer.start();
}

void UBDisplayManager::screenGeometryChanged()
{
    // A clone/extended mode switch may only change screen geometries, without
    // adding or removing a QScreen. Wait until the compositor has settled before
    // rebuilding the available screen list and assigning the display roles.
    mScreenConfigurationChangeTimer.start();
}

void UBDisplayManager::applyScreenConfiguration()
{
    const bool screenListChanged = initScreenIndexes();

    if (screenListChanged || mScreenAddedOrRemoved)
    {
        adjustScreens();
    }
    else
    {
        // Only a geometry change (e.g. resolution) without a change of the screen list:
        // restore the roles cleared by initScreenIndexes() but do not reposition the
        // windows (e.g. would show the board while in desktop mode).
        assignRoles();
    }

    mScreenAddedOrRemoved = false;
}

void UBDisplayManager::monitorScreenGeometry(QScreen* screen)
{
    if (screen)
    {
        connect(screen, &QScreen::geometryChanged,
                this, &UBDisplayManager::screenGeometryChanged,
                Qt::UniqueConnection);
        connect(screen, &QObject::destroyed,
                this, &UBDisplayManager::screenDestroyed,
                Qt::UniqueConnection);
    }
}

void UBDisplayManager::screenDestroyed(QObject* screen)
{
    // The role update is delayed, so make sure that no dangling pointer to
    // a removed screen stays in the list of available screens meanwhile.
    // Only the pointer value is compared, the object is not accessed.
    if (mAvailableScreens.removeAll(static_cast<QScreen*>(screen)) > 0)
    {
        // force notification at next initScreenIndexes()
        mAvailableScreensOutdated = true;
    }
}

void UBDisplayManager::setUseMultiScreen(bool pUse)
{
    mUseMultiScreen = pUse;
}

QSize UBDisplayManager::screenSize(ScreenRole role) const
{
    QScreen* scr = screen(role);
    return scr ? scr->size() : QSize();
}

QSize UBDisplayManager::availableScreenSize(ScreenRole role) const
{
    QScreen* scr = screen(role);
    return scr ? scr->availableSize() : QSize();
}

QRect UBDisplayManager::screenGeometry(ScreenRole role) const
{
    QScreen* scr = screen(role);
    return scr ? scr->geometry() : QRect();
}

qreal UBDisplayManager::physicalDpi(ScreenRole role) const
{
    QScreen* scr = screen(role);
    return scr ? scr->physicalDotsPerInch() : 96.;
}

qreal UBDisplayManager::logicalDpi(ScreenRole role) const
{
    QScreen* scr = screen(role);
    return scr ? scr->logicalDotsPerInch() : 96.;
}

void UBDisplayManager::grab(ScreenRole role, std::function<void (QPixmap)> callback, bool crop) const
{
    QScreen* scr = screen(role);

    if (scr)
    {
        UBPlatformUtils::grabScreen(scr, callback, crop);
    }
    else
    {
        callback(QPixmap());
    }
}

QPixmap UBDisplayManager::grabGlobal(QRect rect) const
{
    QScreen* screen = QGuiApplication::screenAt(rect.topLeft());

    if (screen)
    {
        rect.translate(-screen->geometry().topLeft());
        return screen->grabWindow(0, rect.x(), rect.y(), rect.width(), rect.height());
    }

    return QPixmap();
}


ScreenRole &operator++(ScreenRole &role)
{
    role = ScreenRole(int(role) + 1);
    return role;
}

ScreenRole operator++(ScreenRole &role, int)
{
    ScreenRole old = role;  // copy old value
    ++role;                 // prefix increment
    return old;             // return old value
}
