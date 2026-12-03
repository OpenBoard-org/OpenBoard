/*
 * Code editor: a text area and a row of markup buttons.
 *
 * Every button (and its keyboard shortcut) comes from the `TOOLS` table
 * below: adding a line there is all it takes to add a tool.
 */
(function (widget) {
    'use strict';

    const t = widget.i18n.t;

    const INDENT = '    ';
    const SEPARATOR = null;
    const IS_MAC = /Mac|iPhone|iPad|iPod/i.test(navigator.platform || navigator.userAgent || '');
    const MODIFIER_LABEL = IS_MAC ? 'Cmd+' : 'Ctrl+';
    const ARIA_MODIFIER = IS_MAC ? 'Meta+' : 'Control+';

    /**
     * Longest text, in lines, that a tool inserts with `execCommand`. The cost
     * of that command grows with the square of the number of lines and freezes
     * the page (measured in OpenBoard: 0.2 s for 200 lines, 4.6 s for 1000).
     * Above the limit the text is replaced directly, which Ctrl+Z cannot undo.
     */
    const MAX_UNDOABLE_LINES = 100;

    const ICONS = {
        bulletList:
            '<line x1="9" y1="6" x2="21" y2="6"/><line x1="9" y1="12" x2="21" y2="12"/>' +
            '<line x1="9" y1="18" x2="21" y2="18"/><circle cx="4" cy="6" r="1"/>' +
            '<circle cx="4" cy="12" r="1"/><circle cx="4" cy="18" r="1"/>',
        numberedList:
            '<line x1="10" y1="6" x2="21" y2="6"/><line x1="10" y1="12" x2="21" y2="12"/>' +
            '<line x1="10" y1="18" x2="21" y2="18"/><path d="M4 6h1v4"/><path d="M4 10h2"/>' +
            '<path d="M6 18H4c0-1 2-2 2-3s-1-1.5-2-1"/>',
        listItem:
            '<circle cx="5" cy="12" r="1.5"/><line x1="10" y1="12" x2="21" y2="12"/>',
        image:
            '<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/>' +
            '<polyline points="21 15 16 10 5 21"/>',
        link:
            '<path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/>' +
            '<path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/>'
    };

    /**
     * @typedef {Object} Insertion
     * @property {string} text Text replacing the selection.
     * @property {number} selectStart Start of the part left selected, relative to `text`.
     * @property {number} selectEnd End of that part.
     */

    /**
     * Makes a builder that puts the selection between two tags.
     * With nothing selected, the placeholder (if any) takes its place and is
     * left selected so that typing replaces it.
     * @param {string} open
     * @param {string} close
     * @param {string} [placeholderKey] Key of the placeholder text.
     * @returns {function(string): Insertion}
     */
    function wrap(open, close, placeholderKey) {
        return function (selection) {
            const inner = selection || (placeholderKey ? t(placeholderKey) : '');
            return {
                text: open + inner + close,
                selectStart: open.length,
                selectEnd: open.length + inner.length
            };
        };
    }

    /**
     * Makes a builder for a tag whose address has to be typed: the address is
     * left selected, ready to be replaced.
     * @param {string} open Markup up to the address.
     * @param {function(string): string} close Markup after the address, from the selection.
     * @returns {function(string): Insertion}
     */
    function withAddress(open, close) {
        const address = 'https://';
        return function (selection) {
            return {
                text: open + address + close(selection),
                selectStart: open.length,
                selectEnd: open.length + address.length
            };
        };
    }

    /**
     * Tools in display order.
     * `label`: text key and its values; `glyph` or `icon`: what the button
     * shows; `style`: look of the glyph, a `tool--*` class of the style sheet;
     * `key`: character of the shortcut, typed with Ctrl (or Cmd); `build`:
     * makes the insertion from the selected text.
     *
     * Only a few tools have a shortcut: OpenBoard keeps most Ctrl+letter keys
     * for the board (Ctrl+P is the pen, Ctrl+L the library, Ctrl+S the snap to
     * grid) and they never reach the widget.
     */
    const TOOLS = [
        { label: ['heading', { level: 1 }], glyph: 'H1', key: '1', build: wrap('<h1>', '</h1>', 'enter_title') },
        { label: ['heading', { level: 2 }], glyph: 'H2', key: '2', build: wrap('<h2>', '</h2>', 'enter_title') },
        { label: ['heading', { level: 3 }], glyph: 'H3', key: '3', build: wrap('<h3>', '</h3>', 'enter_title') },
        { label: ['paragraph'], glyph: '\u00B6', build: wrap('<p>', '</p>') },
        SEPARATOR,
        { label: ['bold'], glyph: 'B', key: 'b', build: wrap('<strong>', '</strong>') },
        { label: ['italic'], glyph: 'I', style: 'italic', key: 'i', build: wrap('<em>', '</em>') },
        { label: ['strike'], glyph: 'S', style: 'strike', build: wrap('<del>', '</del>') },
        SEPARATOR,
        { label: ['bullet_list'], icon: ICONS.bulletList, build: wrap('<ul>\n', '\n</ul>') },
        { label: ['numbered_list'], icon: ICONS.numberedList, build: wrap('<ol>\n', '\n</ol>') },
        { label: ['list_item'], icon: ICONS.listItem, build: wrap('<li>', '</li>') },
        SEPARATOR,
        {
            label: ['image'], icon: ICONS.image,
            build: withAddress('<img src="', function (selection) {
                const alt = (selection || t('alt_text')).replace(/"/g, '&quot;');
                return '" alt="' + alt + '">';
            })
        },
        {
            label: ['link'], icon: ICONS.link,
            build: withAddress('<a href="', function (selection) {
                return '">' + (selection || t('text_to_link')) + '</a>';
            })
        }
    ];

    /**
     * Replaces the selection of the text area.
     * @param {HTMLTextAreaElement} textarea
     * @param {function(string): Insertion} build
     */
    function replaceSelection(textarea, build) {
        const start = textarea.selectionStart;
        const insertion = build(textarea.value.slice(start, textarea.selectionEnd));
        const undoable = insertion.text.split('\n').length <= MAX_UNDOABLE_LINES;

        // A clicked tool has taken the focus: it goes back to the text area,
        // where `execCommand` acts and where the user goes on typing.
        textarea.focus();

        // `execCommand` is the only way to edit that keeps the undo history
        // (Ctrl+Z) of the text area. It also sends the `input` event.
        if (!undoable || !document.execCommand('insertText', false, insertion.text)) {
            textarea.setRangeText(insertion.text);
            textarea.dispatchEvent(new Event('input', { bubbles: true }));
        }

        textarea.setSelectionRange(start + insertion.selectStart, start + insertion.selectEnd);
    }

    /**
     * Indents the lines that the selection touches, instead of replacing the
     * selected text as typing would. The same text stays selected.
     * @param {HTMLTextAreaElement} textarea
     */
    function indentLines(textarea) {
        const value = textarea.value;
        const selectionStart = textarea.selectionStart;
        const selectionEnd = textarea.selectionEnd;
        const blockStart = selectionStart === 0 ? 0 : value.lastIndexOf('\n', selectionStart - 1) + 1;
        // A line break that ends the selection belongs to the last line
        // indented: the line after it is left alone.
        const lineEnd = value.indexOf('\n', selectionEnd - 1);
        const blockEnd = lineEnd === -1 ? value.length : lineEnd;
        const block = value.slice(blockStart, blockEnd);
        // Empty lines stay empty.
        const indented = block.replace(/^(?=.)/gm, INDENT);
        const firstShift = selectionStart > blockStart && /^./.test(block) ? INDENT.length : 0;

        if (indented === block) {
            return;
        }
        textarea.setSelectionRange(blockStart, blockEnd);
        replaceSelection(textarea, function () {
            return {
                text: indented,
                selectStart: selectionStart - blockStart + firstShift,
                selectEnd: selectionEnd - blockStart + indented.length - block.length
            };
        });
    }

    /**
     * @param {Object} tool Entry of `TOOLS`.
     * @returns {HTMLButtonElement}
     */
    function createButton(tool) {
        const button = document.createElement('button');
        const upperKey = tool.key ? tool.key.toUpperCase() : '';
        const label = t.apply(null, tool.label) + (upperKey ? ' (' + MODIFIER_LABEL + upperKey + ')' : '');

        button.type = 'button';
        button.className = 'tool' + (tool.style ? ' tool--' + tool.style : '');
        button.title = label;
        button.setAttribute('aria-label', label);
        if (upperKey) {
            button.setAttribute('aria-keyshortcuts', ARIA_MODIFIER + upperKey);
        }

        if (tool.icon) {
            button.innerHTML = '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true">' + tool.icon + '</svg>';
        } else {
            button.textContent = tool.glyph;
        }

        return button;
    }

    /**
     * Builds the tool row and makes the text area react to the tools,
     * to their shortcuts and to the Tab key.
     * Every change made here reaches the text area as an `input` event.
     * @param {HTMLTextAreaElement} textarea
     * @param {HTMLElement} toolbar Empty container receiving the buttons.
     */
    function setup(textarea, toolbar) {
        const buttons = [];
        let activeTool = 0;

        function setActiveTool(index) {
            if (buttons.length === 0) {
                return;
            }
            buttons[activeTool].tabIndex = -1;
            activeTool = (index + buttons.length) % buttons.length;
            buttons[activeTool].tabIndex = 0;
        }

        TOOLS.forEach(function (tool) {
            if (tool === SEPARATOR) {
                const separator = document.createElement('span');
                separator.className = 'tools__separator';
                separator.setAttribute('aria-hidden', 'true');
                toolbar.appendChild(separator);
                return;
            }

            const button = createButton(tool);
            const index = buttons.length;
            button.tabIndex = index === 0 ? 0 : -1;
            button.addEventListener('click', function () {
                setActiveTool(index);
                replaceSelection(textarea, tool.build);
            });
            buttons.push(button);
            toolbar.appendChild(button);
        });

        toolbar.addEventListener('keydown', function (event) {
            if (buttons.length === 0) {
                return;
            }

            let next = null;
            if (event.key === 'ArrowRight') {
                next = activeTool + 1;
            } else if (event.key === 'ArrowLeft') {
                next = activeTool - 1;
            } else if (event.key === 'Home') {
                next = 0;
            } else if (event.key === 'End') {
                next = buttons.length - 1;
            }

            if (next !== null) {
                event.preventDefault();
                setActiveTool(next);
                buttons[activeTool].focus();
            }
        });

        textarea.addEventListener('keydown', function (event) {
            if (event.key === 'Tab' && !event.ctrlKey && !event.metaKey && !event.altKey && !event.shiftKey) {
                // Tab indents, as in a code editor, instead of leaving the text
                // area. Shift+Tab still leaves it, for keyboard-only users.
                event.preventDefault();
                if (textarea.selectionStart === textarea.selectionEnd) {
                    replaceSelection(textarea, function () {
                        return { text: INDENT, selectStart: INDENT.length, selectEnd: INDENT.length };
                    });
                } else {
                    indentLines(textarea);
                }
                return;
            }

            if (!(event.ctrlKey || event.metaKey) || event.altKey) {
                return;
            }

            // Digits by their place: on a French keyboard, the key of 1 types "&",
            // and "1" with Shift, so Shift is allowed with the digits only.
            // Lower case: with Caps Lock on, Ctrl+B comes as "B".
            const code = event.code || '';
            const digit = code.startsWith('Digit');
            if (event.shiftKey && !digit) {
                return;
            }
            const key = digit ? code.slice(5) : (event.key || '').toLowerCase();
            const tool = TOOLS.find(function (candidate) {
                return candidate !== SEPARATOR && candidate.key === key;
            });
            if (tool) {
                event.preventDefault();
                replaceSelection(textarea, tool.build);
            }
        });
    }

    widget.editor = { setup: setup };
})(window.HtmlWidget = window.HtmlWidget || {});
