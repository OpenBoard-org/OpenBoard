/*
 * Link with OpenBoard: where the widget keeps its data.
 *
 * OpenBoard stores widget preferences inside the document, so the HTML
 * travels with the page it is on. Outside OpenBoard (page opened in a
 * browser to work on the widget) values are kept in memory only.
 */
(function (widget) {
    'use strict';

    /**
     * Preference keys. They are written in the documents: renaming one would
     * make the widgets of existing documents lose their HTML or their mode.
     */
    const KEYS = Object.freeze({
        CONTENT: 'iHtml',
        MODE: 'iHtmlMode'
    });

    const API_POLL_MS = 20;

    /** OpenBoard answers within a second: after this, it is only looked for now and then. */
    const API_LATE_MS = 3000;
    const API_LATE_POLL_MS = 250;

    /**
     * Tells whether OpenBoard has published what the widget needs: reading
     * and writing its preferences.
     * @returns {boolean}
     */
    function hasApi() {
        const api = window.sankore;
        return Boolean(api && api.async &&
            typeof api.async.preference === 'function' &&
            typeof api.setPreference === 'function');
    }

    /**
     * Waits for the `sankore` object published by OpenBoard.
     * OpenBoard sets it up through a web channel shortly after the page
     * starts loading, so it may not exist yet when the widget starts.
     * Inside OpenBoard the wait never gives up: going on without the API would
     * save nothing, without the user knowing.
     * @returns {Promise<Object|null>} The API, or null outside OpenBoard.
     */
    function waitForOpenBoard() {
        if (hasApi()) {
            return Promise.resolve(window.sankore);
        }

        // Qt defines `qt` before any script of the page runs: without it,
        // there is no OpenBoard to wait for.
        if (!window.qt) {
            return Promise.resolve(null);
        }

        return new Promise(function (resolve) {
            const start = Date.now();
            let late = false;

            (function poll() {
                if (hasApi()) {
                    resolve(window.sankore);
                    return;
                }
                if (!late && Date.now() - start > API_LATE_MS) {
                    late = true;
                    console.warn('HTML widget: still waiting for the OpenBoard API.');
                }
                setTimeout(poll, late ? API_LATE_POLL_MS : API_POLL_MS);
            })();
        });
    }

    /**
     * Connects to OpenBoard.
     * @returns {Promise<{
     *     api: Object|null,
     *     locale: string,
     *     read: function(string, string): Promise<string>,
     *     write: function(string, string): void
     * }>} `api` is the raw `sankore` object, null outside OpenBoard;
     *     `read(key, fallback)` and `write(key, value)` access the preferences
     *     of the widget.
     */
    async function connect() {
        const api = await waitForOpenBoard();

        if (api) {
            return {
                api: api,
                locale: api.lang,
                read: function (key, fallback) {
                    return api.async.preference(key, fallback);
                },
                write: function (key, value) {
                    api.setPreference(key, value);
                }
            };
        }

        const memory = new Map();
        return {
            api: null,
            locale: navigator.language,
            read: function (key, fallback) {
                return Promise.resolve(memory.has(key) ? memory.get(key) : fallback);
            },
            write: function (key, value) {
                memory.set(key, value);
            }
        };
    }

    widget.storage = { KEYS: KEYS, connect: connect };
})(window.HtmlWidget = window.HtmlWidget || {});
