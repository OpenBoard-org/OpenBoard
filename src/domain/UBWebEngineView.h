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



#ifndef UBWEBENGINEVIEW_H
#define UBWEBENGINEVIEW_H

#include <QMargins>
#include <QPointer>
#include <QWebEngineView>

class QMainWindow;

class UBWebEngineView : public QWebEngineView
{
    Q_OBJECT
public:
    explicit UBWebEngineView(QWidget *parent = nullptr);
    ~UBWebEngineView() override;

    /**
     * Show a web page over an area of this view, as the main frame of a child
     * view, so that it shows even if it refuses to be embedded in a frame.
     * Returns false when the area is outside this view. The caller checks
     * that the URL may be shown.
     */
    bool showWebPage(const QUrl& url, const QRect& area);

    /**
     * Move and resize the web page shown by showWebPage() without reloading it.
     * Returns false when no page is shown or the area is outside this view.
     */
    bool setWebPageArea(const QRect& area);

    /**
     * Delete the view of the web page shown by showWebPage(), if any.
     */
    void hideWebPage();

public slots:
    void inspectPage();
    void closeInspector();

protected:
    void contextMenuEvent(QContextMenuEvent *event) override;
    QWebEngineView *createWindow(QWebEnginePage::WebWindowType type) override;
    void resizeEvent(QResizeEvent* event) override;

private:
    QMainWindow* mInspectorWindow;
    QPointer<UBWebEngineView> mWebPageView;
    QMargins mWebPageMargins;
};

#endif // UBWEBENGINEVIEW_H
