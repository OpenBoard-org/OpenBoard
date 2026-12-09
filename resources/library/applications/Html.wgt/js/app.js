/*
 * HTML widget: entry point.
 *
 * Overview of the scripts (all share the `HtmlWidget` namespace):
 *   i18n.js     texts of the interface, in the language of OpenBoard;
 *   storage.js  link with OpenBoard, where the HTML is saved;
 *   files.js    reading of the HTML file opened by the user;
 *   editor.js   code editor and its markup buttons;
 *   preview.js  rendering of the document and of the pages it leads to;
 *   app.js      this file: wires the above to the page.
 *
 * The HTML lives in one place, the editor. Every change of it is saved at
 * once, and the preview always renders what the editor holds.
 */
(function (widget) {
    'use strict';

    const MODE_CODE = 'code';
    const MODE_PREVIEW = 'preview';

    const NOTICE_MS = 5000;
    /** A notice offering an action stays longer: the user has to read, then aim. */
    const NOTICE_WITH_ACTION_MS = 10000;
    /** OpenBoard answers within a second: after this, the user is told the widget waits for it. */
    const WAITING_NOTICE_MS = 3000;

    const elements = {
        app: document.getElementById('app'),
        codeButton: document.getElementById('mode-code'),
        previewButton: document.getElementById('mode-preview'),
        backButton: document.getElementById('back-to-page'),
        openButton: document.getElementById('open-file'),
        fileInput: document.getElementById('file-input'),
        tools: document.getElementById('tools'),
        editor: document.getElementById('editor'),
        frame: document.getElementById('preview'),
        emptyPreview: document.getElementById('empty-preview'),
        notice: document.getElementById('notice'),
        noticeText: document.getElementById('notice-text'),
        noticeAction: document.getElementById('notice-action')
    };

    const t = widget.i18n.t;
    const KEYS = widget.storage.KEYS;

    let storage = null;
    let preview = null;
    let mode = MODE_CODE;
    /** Preference keys that OpenBoard failed to save and have not succeeded since. */
    const failedKeys = new Set();
    let noticeTimer = 0;
    /** Button offered with the notice: `{label, run}`, or null. */
    let noticeAction = null;
    /** True when the notice tells a state that lasts: it does not hide by itself. */
    let noticeSticky = false;
    let openRequestId = 0;
    let removedWhilePreviewing = false;

    /* ---------------------------------------------------------------- */
    /* Content and modes                                                */
    /* ---------------------------------------------------------------- */

    function isBlank(html) {
        return html.trim() === '';
    }

    function isSavingFailing() {
        return failedKeys.size > 0;
    }

    /**
     * Writes a preference of the widget. When OpenBoard refuses it, a notice
     * says so until every failing key succeeds on a later write.
     * @param {string} key
     * @param {string} value
     */
    function write(key, value) {
        try {
            storage.write(key, value);
        } catch (error) {
            if (!isSavingFailing()) {
                console.error('HTML widget: cannot save', error);
            }
            failedKeys.add(key);
            showNotice(t('save_failed'), null, true);
            return;
        }

        if (failedKeys.delete(key) && !isSavingFailing() && noticeSticky) {
            hideNotice();
        }
    }

    /**
     * Saves the HTML in the document.
     * Every change is saved at once, whatever the size of the HTML: the board
     * saves a page it leaves without waiting for the widget, so a deferred
     * save could miss the last change.
     */
    function saveContent() {
        write(KEYS.CONTENT, elements.editor.value);
    }

    /**
     * Shows the editor or the preview.
     * Asking for the preview while it is shown renders the document again,
     * which makes the "Preview" button a way to restart a page.
     * @param {string} next MODE_CODE or MODE_PREVIEW.
     */
    function showMode(next) {
        mode = next;
        removedWhilePreviewing = false;
        elements.app.dataset.mode = mode;
        elements.codeButton.setAttribute('aria-pressed', String(mode === MODE_CODE));
        elements.previewButton.setAttribute('aria-pressed', String(mode === MODE_PREVIEW));

        if (mode === MODE_PREVIEW) {
            const empty = isBlank(elements.editor.value);
            elements.emptyPreview.hidden = !empty;
            if (empty) {
                preview.clear();
                elements.frame.hidden = true;
            } else {
                elements.frame.hidden = false;
                preview.render(elements.editor.value);
            }
        } else {
            preview.clear();
        }
    }

    /**
     * Shows a mode and saves it, so that the document reopens in that mode.
     * @param {string} next MODE_CODE or MODE_PREVIEW.
     */
    function setMode(next) {
        showMode(next);
        write(KEYS.MODE, next);
    }

    /**
     * Replaces the whole HTML and shows it in the given mode.
     * @param {string} html
     * @param {string} next MODE_CODE or MODE_PREVIEW.
     */
    function setContent(html, next) {
        elements.editor.value = html;
        saveContent();
        setMode(next);
    }

    /* ---------------------------------------------------------------- */
    /* Notice: short message at the bottom, with an optional action     */
    /* ---------------------------------------------------------------- */

    /**
     * Moves the keyboard focus out of the notice before its button goes:
     * otherwise it would fall back to the page itself, where the next Tab
     * starts over.
     */
    function leaveNotice() {
        if (elements.notice.contains(document.activeElement)) {
            elements.openButton.focus();
        }
    }

    function hideNotice() {
        clearTimeout(noticeTimer);
        noticeAction = null;
        noticeSticky = false;
        leaveNotice();
        elements.notice.hidden = true;
    }

    /**
     * Ends a temporary notice: restores the sticky save warning if saving is
     * still failing, otherwise hides the notice.
     */
    function dismissNotice() {
        if (isSavingFailing()) {
            showNotice(t('save_failed'), null, true);
        } else {
            hideNotice();
        }
    }

    /**
     * Shows a message, which hides by itself after a while unless it is sticky.
     * @param {string} text
     * @param {?{label: string, run: function(): void}} [action] Button offered
     *     with the message.
     * @param {boolean} [sticky] Kept until replaced or hidden, for a state that
     *     lasts.
     */
    function showNotice(text, action, sticky) {
        clearTimeout(noticeTimer);
        noticeAction = action || null;
        noticeSticky = Boolean(sticky);
        if (!noticeAction) {
            leaveNotice();
        }

        elements.noticeText.textContent = text;
        elements.noticeAction.hidden = !noticeAction;
        if (noticeAction) {
            elements.noticeAction.textContent = noticeAction.label;
        }

        elements.notice.hidden = false;
        if (!noticeSticky) {
            noticeTimer = setTimeout(dismissNotice, noticeAction ? NOTICE_WITH_ACTION_MS : NOTICE_MS);
        }
    }

    function runNoticeAction() {
        const action = noticeAction;
        hideNotice();
        if (action) {
            action.run();
        }
    }

    /* ---------------------------------------------------------------- */
    /* "Open": an HTML file replaces the HTML of the widget             */
    /* ---------------------------------------------------------------- */

    /**
     * Shows an HTML file in place of the current HTML.
     * When there was some HTML before, the notice offers to bring it back.
     * @param {File} file
     */
    async function openFile(file) {
        const requestId = ++openRequestId;
        const result = await widget.files.read(file);

        if (requestId !== openRequestId) {
            return;
        }

        if (!result.ok) {
            // The offer to bring back the HTML that a previous file replaced
            // stays: it would be lost otherwise.
            showNotice(t(result.reason), noticeAction);
            return;
        }

        const previous = { html: elements.editor.value, mode: mode };
        setContent(result.html, MODE_PREVIEW);
        if (isSavingFailing()) {
            // The warning that nothing is saved stays in view.
            return;
        }

        // Compared as the editor holds them: it stores the line ends of a
        // Windows file (CR LF) as LF.
        const replaced = !isBlank(previous.html) && previous.html !== elements.editor.value;
        showNotice(t('file_loaded', { name: file.name }), replaced ? {
            label: t('undo'),
            run: function () {
                setContent(previous.html, previous.mode);
            }
        } : null);
    }

    /**
     * Makes the "Open" button show the file chooser of OpenBoard, which
     * answers through the hidden file input.
     */
    function setupFileChooser() {
        elements.openButton.addEventListener('click', function () {
            elements.fileInput.click();
        });

        elements.fileInput.addEventListener('change', function () {
            const file = elements.fileInput.files[0];
            // Emptied so that choosing the same file again is still a change.
            elements.fileInput.value = '';
            if (file) {
                openFile(file).catch(function (error) {
                    console.error('HTML widget: cannot open the file', error);
                });
            }
        });
    }

    /* ---------------------------------------------------------------- */
    /* Start                                                            */
    /* ---------------------------------------------------------------- */

    /**
     * Shows the interface in a language.
     * @param {string} locale Language tag, such as "fr-CH".
     */
    function applyLanguage(locale) {
        document.documentElement.lang = widget.i18n.setLanguage(locale);
        widget.i18n.translate(document);
    }

    /**
     * Follows the light or dark theme of OpenBoard.
     * OpenBoard sends `themeChanged` to some of its views only: in the others
     * the widget keeps the theme it found when it was loaded.
     * @param {Object|null} api OpenBoard `sankore` object.
     */
    function followTheme(api) {
        // OpenBoard versions without a dark theme do not have `isDarkMode`.
        if (!api || typeof api.isDarkMode !== 'boolean') {
            return;
        }

        function apply(isDark) {
            document.documentElement.dataset.theme = isDark ? 'dark' : 'light';
        }

        apply(api.isDarkMode);
        if (api.themeChanged) {
            api.themeChanged.connect(apply);
        }
    }

    /**
     * Tells OpenBoard that the widget takes no dropped object. What is
     * released over it then goes to the board, without the question the board
     * asks for a widget that accepts drops.
     * @param {Object|null} api OpenBoard `sankore` object.
     */
    function refuseDrops(api) {
        if (api && typeof api.enableDropOnWidget === 'function') {
            api.enableDropOnWidget(false, false);
        }
    }

    /**
     * Makes the controls act: the markup tools, the buttons of the bar and of
     * the notice, and the saving of what is typed.
     */
    function setupControls() {
        widget.editor.setup(elements.editor, elements.tools);

        elements.codeButton.addEventListener('click', function () {
            setMode(MODE_CODE);
        });
        elements.previewButton.addEventListener('click', function () {
            setMode(MODE_PREVIEW);
        });
        elements.backButton.addEventListener('click', function () {
            preview.back();
        });
        elements.noticeAction.addEventListener('click', runNoticeAction);
        setupFileChooser();

        elements.editor.addEventListener('input', function () {
            // Bringing the previous HTML back would discard this change.
            if (!noticeSticky) {
                hideNotice();
            }
            saveContent();
        });

        // The HTML is limited as the files that can be opened are. Counted in
        // characters: for HTML, mostly ASCII, about the bytes of a file.
        elements.editor.addEventListener('paste', function (event) {
            const editor = elements.editor;
            const pasted = event.clipboardData ? event.clipboardData.getData('text/plain') : '';
            const length = editor.value.length - (editor.selectionEnd - editor.selectionStart) + pasted.length;
            if (length > widget.files.MAX_BYTES && length > editor.value.length) {
                event.preventDefault();
                showNotice(t('paste_too_large'));
            }
        });

        // OpenBoard keeps deleted widgets alive on the Undo stack: stop the
        // media of the frame and close any site shown over it when removed,
        // show the document again when back. Each signal is connected on its
        // own, so that a host lacking one still gets the other.
        // Signal names must be followed immediately by `.connect` for OpenBoard's
        // widget compatibility scanner (UBWidgetUpgradeAdaptor).
        if (window.widget) {
            try {
                window.widget.onremove.connect(function () {
                    removedWhilePreviewing = mode === MODE_PREVIEW && !isBlank(elements.editor.value);
                    preview.clear();
                });
            } catch (unsupportedSignal) {
                // Host without this W3C widget signal.
            }
            try {
                window.widget.onenter.connect(function () {
                    if (removedWhilePreviewing) {
                        removedWhilePreviewing = false;
                        if (mode === MODE_PREVIEW && !isBlank(elements.editor.value)) {
                            preview.render(elements.editor.value);
                        }
                    }
                });
            } catch (unsupportedSignal) {
                // Host without this W3C widget signal.
            }
        }
    }

    /**
     * Starts the widget: connects to OpenBoard, then shows the saved HTML in
     * its saved mode.
     */
    async function start() {
        // The language of the browser, until OpenBoard tells its own.
        applyLanguage(navigator.language);

        const waiting = setTimeout(function () {
            showNotice(t('no_openboard'), null, true);
        }, WAITING_NOTICE_MS);

        try {
            storage = await widget.storage.connect();

            applyLanguage(storage.locale || navigator.language);
            followTheme(storage.api);
            refuseDrops(storage.api);

            preview = widget.preview.create(elements.frame, storage.api, function (away, site) {
                elements.backButton.hidden = !away;
                elements.app.dataset.site = site ? 'true' : 'false';
            });

            const [savedHtml, savedMode] = await Promise.all([
                storage.read(KEYS.CONTENT, ''),
                storage.read(KEYS.MODE, MODE_CODE)
            ]);
            const html = typeof savedHtml === 'string' ? savedHtml : '';

            // The editor and controls are unlocked once the saved HTML is in
            // place: until then, nothing can be done that it would replace or
            // that would not be saved.
            elements.editor.value = html;
            setupControls();
            elements.codeButton.disabled = false;
            elements.previewButton.disabled = false;
            elements.openButton.disabled = false;
            elements.editor.disabled = false;
            hideNotice();

            if (savedMode === MODE_PREVIEW && !isBlank(html)) {
                // Shown without saving: this mode is the one the document holds.
                showMode(MODE_PREVIEW);
            }
        } finally {
            clearTimeout(waiting);
            elements.editor.removeAttribute('aria-busy');
        }
    }

    start().catch(function (error) {
        console.error('HTML widget: cannot start', error);
        // The editor stays locked: what the document holds is not touched.
        if (elements.editor.disabled) {
            showNotice(t('start_failed'), null, true);
        }
    });
})(window.HtmlWidget = window.HtmlWidget || {});
