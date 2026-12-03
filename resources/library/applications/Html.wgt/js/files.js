/*
 * Reading the HTML file opened by the user.
 *
 * Only the text of the file is taken: it is then stored in the document like
 * typed code. Files it refers to with relative paths (images, style sheets)
 * are not carried along.
 */
(function (widget) {
    'use strict';

    /**
     * The HTML is saved inside the OpenBoard page. Beyond a few megabytes it
     * would slow down every save and load of that page, and a file that big
     * is almost always a mistake (wrong file chosen).
     * The `too_large` and `paste_too_large` texts of js/i18n.js state this limit.
     */
    const MAX_FILE_BYTES = 5 * 1024 * 1024;

    const HTML_NAME = /\.html?$/i;
    const LEGACY_ENCODING = 'windows-1252';
    const CHARSET_SNIFF_BYTES = 4096;

    /**
     * @param {File} file
     * @returns {boolean} Whether the file looks like an HTML document.
     */
    function isHtml(file) {
        return file.type === 'text/html' || HTML_NAME.test(file.name);
    }

    /**
     * Recognises UTF-16 saved without a byte order mark. The characters of
     * the markup are ASCII, so one byte of each pair is zero, always the same.
     * @param {Uint8Array} bytes
     * @returns {string|null} "utf-16le", "utf-16be", or null for other bytes.
     */
    function utf16WithoutMark(bytes) {
        const length = Math.min(bytes.length, CHARSET_SNIFF_BYTES) & ~1;
        const pairs = length / 2;
        let evenZeros = 0;
        let oddZeros = 0;

        for (let i = 0; i < length; i += 2) {
            if (bytes[i] === 0) {
                evenZeros++;
            }
            if (bytes[i + 1] === 0) {
                oddZeros++;
            }
        }

        if (oddZeros > pairs / 4 && evenZeros * 50 <= oddZeros) {
            return 'utf-16le';
        }
        if (evenZeros > pairs / 4 && oddZeros * 50 <= evenZeros) {
            return 'utf-16be';
        }
        return null;
    }

    /**
     * Decodes the bytes of an HTML file.
     * UTF-16 is recognised by its byte order mark, or without one by its zero
     * bytes. Otherwise UTF-8 is tried first: bytes that are not valid UTF-8
     * come from an older page, whose declared encoding is used, or
     * Windows-1252 by default.
     * @param {ArrayBuffer} buffer
     * @returns {string}
     */
    function decode(buffer) {
        const bytes = new Uint8Array(buffer);

        if (bytes[0] === 0xFF && bytes[1] === 0xFE) {
            return new TextDecoder('utf-16le').decode(buffer);
        }
        if (bytes[0] === 0xFE && bytes[1] === 0xFF) {
            return new TextDecoder('utf-16be').decode(buffer);
        }
        const utf16 = utf16WithoutMark(bytes);
        if (utf16) {
            return new TextDecoder(utf16).decode(buffer);
        }

        try {
            return new TextDecoder('utf-8', { fatal: true }).decode(buffer);
        } catch (notUtf8) {
            const head = new TextDecoder(LEGACY_ENCODING).decode(buffer.slice(0, CHARSET_SNIFF_BYTES));
            const declared = /<meta[^>]+charset\s*=\s*["']?\s*([\w-]+)/i.exec(head);
            // UTF-8 already failed strict decoding above; fall back to the legacy encoding.
            const encoding = declared && !/^utf-?8$/i.test(declared[1]) ? declared[1] : LEGACY_ENCODING;

            try {
                return new TextDecoder(encoding).decode(buffer);
            } catch (unknownEncoding) {
                return new TextDecoder(LEGACY_ENCODING).decode(buffer);
            }
        }
    }

    /**
     * Reads an HTML file.
     * @param {File} file
     * @returns {Promise<{ok: true, html: string} | {ok: false, reason: string}>}
     *     `reason` is the key of the message to show: "not_html", "too_large",
     *     "empty_file" or "read_error".
     */
    async function read(file) {
        if (!isHtml(file)) {
            return { ok: false, reason: 'not_html' };
        }
        if (file.size > MAX_FILE_BYTES) {
            return { ok: false, reason: 'too_large' };
        }

        let html;
        try {
            // Read through `Response`: `file.arrayBuffer()` is missing from the
            // web engine of Qt 5.12 and 5.13, which OpenBoard also runs on.
            html = decode(await new Response(file).arrayBuffer());
        } catch (error) {
            console.warn('HTML widget: cannot read ' + file.name, error);
            return { ok: false, reason: 'read_error' };
        }

        // Text has no null character: this is an image or another binary file
        // given an HTML name.
        if (html.indexOf('\u0000') !== -1) {
            return { ok: false, reason: 'not_html' };
        }
        if (!/\S/.test(html)) {
            return { ok: false, reason: 'empty_file' };
        }
        return { ok: true, html: html };
    }

    widget.files = { MAX_BYTES: MAX_FILE_BYTES, read: read };
})(window.HtmlWidget = window.HtmlWidget || {});
