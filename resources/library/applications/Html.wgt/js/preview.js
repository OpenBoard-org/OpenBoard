/*
 * Preview: the document rendered in a frame.
 *
 * Three things can be on screen:
 *   1. the document itself, loaded in the frame through `srcdoc`;
 *   2. a web site the document leads to: link of the HTML or of an SVG
 *      image, image map, script changing the location or opening a window,
 *      form sent with GET, also from a frame of the document. Most sites
 *      refuse to load inside a frame, so OpenBoard shows it in a browser
 *      view laid exactly over the frame (`sankore.showWebPage`);
 *   3. another page loaded in the frame by the document (relative link,
 *      local file, form sent with POST).
 *
 * In cases 2 and 3 the preview is "away" from the document: the widget then
 * offers a way back, see `back()`. An OpenBoard without `showWebPage` loads
 * web sites in the frame: a site that refuses to be framed then shows the
 * refusal of the web engine, with the same way back.
 *
 * A link to a place of the document scrolls to it, and a link to the widget
 * page itself (`href=""`) loads the document again, as reloading would.
 */
(function (widget) {
    'use strict';

    /** Address of a document loaded through `srcdoc`. */
    const DOCUMENT_URL = 'about:srcdoc';

    /** Namespace of the `xlink:href` attribute of older SVG links. */
    const XLINK = 'http://www.w3.org/1999/xlink';

    /** A complete document has a doctype or the tags of the page structure. */
    const FULL_DOCUMENT = /<(?:!doctype|html|head|body)[\s>]/i;

    /** Comments of the HTML: a tag written in one does not make a document. */
    const COMMENT = /<!--[\s\S]*?-->/g;

    /**
     * Gives a bare piece of HTML a look that stays readable on the board, with
     * the font and the light colours of css/style.css.
     */
    const SNIPPET_STYLE =
        'body{margin:16px;background:#FFFFFF;color:#1F2937;' +
        'font:16px/1.5 system-ui,-apple-system,"Segoe UI",Roboto,"Helvetica Neue",Arial,sans-serif}' +
        'img,video{max-width:100%;height:auto}' +
        'a{color:#1E5FA0}';

    /**
     * Turns the HTML of the editor into a complete document.
     * A complete document (an HTML file, typically) is shown untouched; a
     * snippet such as `<h1>Title</h1>` is placed in a minimal page.
     * @param {string} html
     * @returns {string}
     */
    function toDocument(html) {
        if (FULL_DOCUMENT.test(html.replace(COMMENT, ''))) {
            return html;
        }
        return '<!DOCTYPE html><html><head><meta charset="utf-8"><style>' + SNIPPET_STYLE +
            '</style></head><body>' + html + '</body></html>';
    }

    /** Returns an address without its fragment. */
    function withoutFragment(address) {
        return String(address || '').split('#')[0];
    }

    /** Returns an address without its query and its fragment. */
    function withoutQuery(address) {
        return String(address || '').split(/[?#]/)[0];
    }

    /**
     * Returns the lower-cased target browsing context of a link, falling back
     * to any `<base target>` in its document.
     * @param {Element} link Link of the HTML or of an SVG image.
     * @returns {string}
     */
    function effectiveTarget(link) {
        // An attribute: the `target` property of an SVG link is not a string.
        const own = link.getAttribute('target');
        if (own) {
            return own.trim().toLowerCase();
        }
        const base = link.ownerDocument && link.ownerDocument.querySelector('base[target]');
        return base ? String(base.getAttribute('target') || '').trim().toLowerCase() : '';
    }

    /**
     * Returns the address written in a link: `href` of the HTML and of SVG 2,
     * `xlink:href` of older SVG images. Null when there is none.
     * @param {Element} link Link of the HTML or of an SVG image.
     * @returns {string|null}
     */
    function hrefOf(link) {
        // Attributes: the `href` property of an SVG link is not a string.
        const href = link.getAttribute('href');
        return href !== null ? href : link.getAttributeNS(XLINK, 'href');
    }

    /**
     * Returns an address as a URL, or null when it is not a valid one
     * (`https://` without a site, for instance).
     * @param {*} address Absolute address, or relative to `base`.
     * @param {string} [base]
     * @returns {URL|null}
     */
    function resolve(address, base) {
        if (address === undefined || address === null) {
            return null;
        }
        const text = String(address).trim();
        try {
            // The base of a `srcdoc` document is the file address of the
            // widget, which would turn `//example.org/` into a file.
            return /^\/\/[^/]/.test(text) && !/^https?:/i.test(String(base || ''))
                ? new URL('https:' + text) : new URL(text, base);
        } catch (invalid) {
            return null;
        }
    }

    /** Whether a URL leads to a web site. */
    function isWeb(url) {
        return Boolean(url) && (url.protocol === 'http:' || url.protocol === 'https:');
    }

    /**
     * Returns the address as a URL when it leads to a web site, else null.
     * @param {*} address Absolute address, or relative to `base`.
     * @param {string} [base]
     * @returns {URL|null}
     */
    function webUrl(address, base) {
        const url = resolve(address, base);
        return isWeb(url) ? url : null;
    }

    /**
     * Returns the link a click lands on, or null: `<a>` or `<area>` of the
     * HTML, `<a>` of an SVG image, also inside the shadow tree of a
     * component.
     * @param {MouseEvent} event
     * @returns {Element|null}
     */
    function clickedLink(event) {
        const path = event.composedPath();
        for (let i = 0; i < path.length; i++) {
            const node = path[i];
            if (node.nodeType === 1 && (node.localName === 'a' || node.localName === 'area')
                && hrefOf(node) !== null) {
                return node;
            }
        }
        return null;
    }

    /** Whether the document has a frame of this name, which links can target. */
    function hasNamedFrame(doc, name) {
        if (!doc || !doc.querySelectorAll) {
            return false;
        }
        const frames = doc.querySelectorAll('iframe[name], frame[name]');
        for (let i = 0; i < frames.length; i++) {
            if (String(frames[i].getAttribute('name') || '').trim().toLowerCase() === name) {
                return true;
            }
        }
        return false;
    }

    /**
     * Whether a link with this target would replace the widget page: `_top`
     * and `_parent` do, and so does a new window (`_blank`, or a frame name
     * the document does not have), which OpenBoard opens in the widget.
     * @param {string} target Lower-cased target, see `effectiveTarget()`.
     * @param {Document} doc Document of the link.
     * @returns {boolean}
     */
    function replacesWidget(target, doc) {
        if (!target || target === '_self') {
            return false;
        }
        if (target === '_top' || target === '_parent' || target === '_blank') {
            return true;
        }
        return !hasNamedFrame(doc, target);
    }

    /**
     * Scrolls a `srcdoc` document to an in-page fragment without letting the
     * browser resolve `#id` against the widget's own `index.html` URL.
     * @param {Document} doc
     * @param {string} rawId Fragment without its leading `#`.
     */
    function scrollToFragment(doc, rawId) {
        if (!doc) {
            return;
        }
        if (!rawId) {
            if (doc.defaultView) {
                doc.defaultView.scrollTo(0, 0);
            }
            return;
        }

        let id = rawId;
        try {
            id = decodeURIComponent(rawId);
        } catch (malformed) {
            // Keep raw fragment if percent-encoding is malformed.
        }

        let destination = doc.getElementById(id) || doc.getElementById(rawId);
        if (!destination && doc.getElementsByName) {
            const named = doc.getElementsByName(id);
            for (let i = 0; i < named.length; i++) {
                if (named[i].tagName && named[i].tagName.toLowerCase() === 'a') {
                    destination = named[i];
                    break;
                }
            }
            if (!destination && named.length > 0) {
                destination = named[0];
            }
        }

        if (destination && typeof destination.scrollIntoView === 'function') {
            destination.scrollIntoView();
        } else if (id.toLowerCase() === 'top' && doc.defaultView) {
            doc.defaultView.scrollTo(0, 0);
        }
    }

    /**
     * Creates the preview controller of a frame.
     * The frame keeps the origin of the widget, so that the links of the
     * document can be intercepted and its navigation detected. Its sandbox
     * (index.html) keeps a document from replacing the widget page or opening
     * windows by mistake, but it is no wall: a document of the same origin
     * can reach the widget page and lift it. The preview runs the HTML of the
     * user with the rights of the widget, as the widget always did.
     * @param {HTMLIFrameElement} frame
     * @param {Object|null} api OpenBoard `sankore` object, null outside OpenBoard.
     * @param {function(boolean, boolean): void} onAwayChange Called with
     *     `(away, site)` each time whether the preview is away from the
     *     document, or showing a site in an OpenBoard view, changes.
     * @returns {{render: function(string): void, clear: function(): void, back: function(): void}}
     */
    function create(frame, api, onAwayChange) {
        // Older OpenBoard versions cannot show a site: links then open in the frame.
        const canShowSites = Boolean(api && api.showWebPage && api.hideWebPage);
        const canResizeSites = Boolean(canShowSites && typeof api.setWebPageArea === 'function');
        // The widget page, which is also the base of the document.
        const widgetPage = withoutQuery(window.location.href);

        // HTML of the document, kept to load it again in `back()`.
        let html = '';
        // Whether the frame is meant to show the document: true from
        // `render()` to `clear()`.
        let rendered = false;
        // The two ways of being away: cases 2 and 3 of the top of this file.
        let siteShown = false;
        let frameAway = false;
        let lastAway = false;
        let lastSite = false;
        let showRequestId = 0;
        // Address of the site shown, so that a double click shows it once.
        let shownUrl = '';
        // Distances of the frame to the borders of the widget when the site
        // area was last sent to OpenBoard, so that ordinary resizes need no update.
        let lastSiteMargins = null;
        let siteAreaObserver = null;
        // Documents of the frame whose links are already watched.
        const watched = new WeakSet();
        let watchRequestId = 0;

        function notifyAway() {
            const away = siteShown || frameAway;
            if (away !== lastAway || siteShown !== lastSite) {
                lastAway = away;
                lastSite = siteShown;
                onAwayChange(away, siteShown);
            }
        }

        function isWidgetPage(url) {
            return withoutQuery(url.href) === widgetPage;
        }

        function frameMargins(area) {
            return [
                Math.round(area.left),
                Math.round(area.top),
                Math.round(window.innerWidth - area.right),
                Math.round(window.innerHeight - area.bottom)
            ];
        }

        function sameMargins(a, b) {
            return Boolean(a && b) &&
                a[0] === b[0] && a[1] === b[1] && a[2] === b[2] && a[3] === b[3];
        }

        /**
         * Updates the area of the OpenBoard site view when the chrome around
         * the frame changes size (low-height layout breakpoint, docked notice).
         * Ordinary resizes keep the same margins and are already tracked by
         * OpenBoard itself.
         */
        function syncSiteArea() {
            if (!siteShown || !canResizeSites) {
                return;
            }
            const area = frame.getBoundingClientRect();
            if (area.width <= 0 || area.height <= 0) {
                return;
            }
            const margins = frameMargins(area);
            if (sameMargins(margins, lastSiteMargins)) {
                return;
            }
            lastSiteMargins = margins;
            api.setWebPageArea(area.left, area.top, area.width, area.height);
        }

        function startWatchingSiteArea() {
            if (!canResizeSites || siteAreaObserver) {
                return;
            }
            if (typeof ResizeObserver === 'function') {
                siteAreaObserver = new ResizeObserver(syncSiteArea);
                siteAreaObserver.observe(frame);
                siteAreaObserver.observe(document.documentElement);
            } else {
                window.addEventListener('resize', syncSiteArea);
                siteAreaObserver = {
                    disconnect: function () {
                        window.removeEventListener('resize', syncSiteArea);
                    }
                };
            }
        }

        function stopWatchingSiteArea() {
            if (siteAreaObserver) {
                siteAreaObserver.disconnect();
                siteAreaObserver = null;
            }
            lastSiteMargins = null;
        }

        function showSite(url) {
            if (siteShown && url === shownUrl) {
                return;
            }
            const wasShown = siteShown;
            const previousUrl = shownUrl;
            const previousMargins = lastSiteMargins;

            // Mark the site as shown before measuring, so that any visible
            // notice docks under the stage and the frame has its final size.
            siteShown = true;
            shownUrl = url;
            notifyAway();

            // The view covers the frame: same place, same size. OpenBoard
            // keeps it there when the widget is resized, and `syncSiteArea()`
            // updates it if the chrome around the frame changes size.
            const area = frame.getBoundingClientRect();
            if (area.width <= 0 || area.height <= 0) {
                siteShown = wasShown;
                shownUrl = previousUrl;
                notifyAway();
                return;
            }

            const requestId = ++showRequestId;
            lastSiteMargins = frameMargins(area);
            startWatchingSiteArea();
            api.showWebPage(url, area.left, area.top, area.width, area.height, function (shown) {
                if (shown === false && requestId === showRequestId && siteShown) {
                    siteShown = wasShown;
                    shownUrl = previousUrl;
                    lastSiteMargins = previousMargins;
                    if (!siteShown) {
                        stopWatchingSiteArea();
                    }
                    notifyAway();
                    syncSiteArea();
                }
            });
        }

        function hideSite() {
            showRequestId++;
            if (!siteShown) {
                return;
            }
            stopWatchingSiteArea();
            api.hideWebPage();
            siteShown = false;
            shownUrl = '';
            notifyAway();
        }

        /**
         * Follows a link of a document of the frame, clicked with the main
         * button (also with Ctrl or Shift, or through the Enter key), or with
         * the middle one, which would open a new window.
         * @param {MouseEvent} event `click` or `auxclick`.
         */
        function onLinkClick(event) {
            const middle = event.type === 'auxclick';
            if (event.defaultPrevented || event.button !== (middle ? 1 : 0)) {
                return;
            }
            const link = clickedLink(event);
            // The web engine downloads what a `download` link leads to.
            if (!link || link.hasAttribute('download')) {
                return;
            }

            const doc = link.ownerDocument;
            const rawHref = hrefOf(link).trim();
            const address = resolve(rawHref, link.baseURI);

            // A fragment alone leads to a place of the document. The base of
            // a `srcdoc` document, the widget page or a `<base href>`, would
            // make it lead elsewhere.
            if (rawHref.charAt(0) === '#') {
                if (middle || !address || withoutFragment(address.href) !== withoutFragment(doc.URL)) {
                    event.preventDefault();
                    scrollToFragment(doc, rawHref.slice(1));
                }
                return;
            }

            // Nothing to follow, as `https://` without a site.
            if (!address) {
                event.preventDefault();
                return;
            }

            // `href=""` and the like: the document again, rather than the
            // widget page in its own preview.
            if (isWidgetPage(address)) {
                event.preventDefault();
                render(html);
                return;
            }

            // A web site opens over the frame, whatever the target of the link.
            if (isWeb(address) && canShowSites) {
                event.preventDefault();
                showSite(address.href);
                return;
            }

            if (!middle && !replacesWidget(effectiveTarget(link), doc)) {
                return;
            }

            // A link to a new window or to the whole widget page: a web page
            // or a file opens where the link is instead, anything else stays
            // where it is.
            event.preventDefault();
            if ((isWeb(address) || address.protocol === 'file:') && doc.defaultView) {
                doc.defaultView.location.assign(address.href);
            }
        }

        /**
         * Watches the navigation of a document of the frame: shows over the
         * frame the web sites that it opens other than by a link (a script
         * changing its location or opening a window, a form sent with GET),
         * and keeps the widget page out of the frame. Web engines without the
         * Navigation API (Qt 5, Qt 6.2 and 6.3) still load in the frame what
         * scripts and forms lead to.
         * @param {Window} win Window of the document.
         */
        function watchNavigation(win) {
            if (win.navigation && win.navigation.addEventListener) {
                win.navigation.addEventListener('navigate', function (event) {
                    if (!event.cancelable || event.destination.sameDocument
                        || event.navigationType === 'traverse'
                        || typeof event.downloadRequest === 'string') {
                        return;
                    }
                    const destination = resolve(event.destination.url);
                    if (destination && isWidgetPage(destination)) {
                        event.preventDefault();
                        if (destination.hash) {
                            scrollToFragment(win.document, destination.hash.slice(1));
                        } else {
                            render(html);
                        }
                        return;
                    }
                    // A site view cannot send the data of a POST form.
                    if (canShowSites && isWeb(destination) && !event.formData) {
                        event.preventDefault();
                        showSite(destination.href);
                    }
                });
            }

            if (!canShowSites) {
                return;
            }
            // The sandbox of the frame blocks new windows, see `create()`.
            const open = win.open;
            win.open = function (address) {
                const site = webUrl(address, win.document.baseURI);
                if (!site) {
                    return open.apply(win, arguments);
                }
                showSite(site.href);
                // No window to give back: the site is in a view of OpenBoard.
                return null;
            };
        }

        /**
         * Watches the links and the navigation of a document of the frame,
         * and of the frames it holds.
         * @param {Document|null} doc Null for a page of another origin.
         */
        function watch(doc) {
            if (!doc || watched.has(doc)) {
                return;
            }
            watched.add(doc);
            doc.addEventListener('click', onLinkClick);
            doc.addEventListener('auxclick', onLinkClick);
            if (doc.defaultView) {
                watchNavigation(doc.defaultView);
            }

            // Frames showing pages of the same origin (`srcdoc`, page written
            // by a script) are watched too. Those of other sites cannot be:
            // their links stay theirs.
            doc.addEventListener('load', function (event) {
                const element = event.target;
                if (element.localName === 'iframe' || element.localName === 'frame') {
                    watch(element.contentDocument);
                }
            }, true);
            const frames = doc.querySelectorAll('iframe, frame');
            for (let i = 0; i < frames.length; i++) {
                watch(frames[i].contentDocument);
            }
        }

        /**
         * Watches the document being loaded as soon as the frame has it:
         * `load` waits for its images and frames, which can take long.
         * @param {Document|null} previous Document of the frame before.
         */
        function watchSoon(previous) {
            const requestId = ++watchRequestId;
            (function poll() {
                if (requestId !== watchRequestId || !rendered) {
                    return;
                }
                const doc = frame.contentDocument;
                if (doc && doc !== previous && withoutFragment(doc.URL) === DOCUMENT_URL) {
                    watch(doc);
                } else {
                    // A timer rather than an animation frame, which a hidden
                    // page never gets.
                    window.setTimeout(poll, 20);
                }
            })();
        }

        /**
         * Shows a document. Always loads it afresh, also when it is the one
         * already shown.
         * @param {string} source HTML of the editor.
         */
        function render(source) {
            html = source;
            rendered = true;
            frameAway = false;
            hideSite();
            notifyAway();
            const previous = frame.contentDocument;
            frame.srcdoc = toDocument(html);
            watchSoon(previous);
        }

        /**
         * Unloads the document, which stops its sounds, videos and scripts,
         * and closes the site shown over it.
         */
        function clear() {
            rendered = false;
            frameAway = false;
            hideSite();
            notifyAway();
            // An empty document rather than no `srcdoc` at all: a frame that
            // loses the attribute keeps its page loaded in the web engines of
            // Qt 5 and of Qt 6.2 and 6.3.
            frame.srcdoc = '';
        }

        /**
         * Comes back to the document, in one click.
         * Closing a site reveals the document as it was left (scroll
         * position, answers typed in a form). A frame that loaded another
         * page has lost the document, which is loaded again, also when a
         * site is shown over that page.
         */
        function back() {
            if (frameAway) {
                render(html);
            } else {
                hideSite();
            }
        }

        // Fires for every page the frame loads: the document, the blank page
        // left by `clear()`, and any page the document leads to.
        frame.addEventListener('load', function () {
            // The page is complete: `watchSoon()` can stop waiting for it.
            watchRequestId++;

            // Null when the frame went to a page of another origin, or to the
            // refusal of a site that cannot be shown in a frame.
            const loaded = frame.contentDocument;

            frameAway = rendered && (!loaded || withoutFragment(loaded.URL) !== DOCUMENT_URL);
            notifyAway();

            watch(loaded);
        });

        // The widget page may have been reloaded while a site was shown:
        // the view of that site belongs to OpenBoard and would stay on top.
        if (canShowSites) {
            api.hideWebPage();
        }

        return { render: render, clear: clear, back: back };
    }

    widget.preview = { create: create };
})(window.HtmlWidget = window.HtmlWidget || {});
