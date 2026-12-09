/*
 * Interface texts of the HTML widget.
 *
 * A key missing in a language falls back to English, so a text can be added
 * in English first and translated later.
 */
(function (widget) {
    'use strict';

    const FALLBACK_LANGUAGE = 'en';

    const STRINGS = {
        en: {
            mode_label: 'Display',
            code: 'Code',
            preview: 'Preview',
            back_to_page: 'Back to my page',
            open: 'Open',
            open_file: 'Open an HTML file',
            placeholder: 'Write HTML here, or open a file.',
            empty_preview: 'Nothing to show yet',
            empty_hint: 'Write some code, or open an HTML file.',
            file_loaded: '{name} is displayed.',
            undo: 'Undo',
            not_html: 'This file is not an HTML file.',
            too_large: 'This file is too large (5 MB at most).',
            read_error: 'The file could not be read.',
            empty_file: 'This file is empty.',
            paste_too_large: 'Nothing was pasted: the HTML would exceed 5 MB.',
            no_openboard: 'OpenBoard is not answering yet. The widget will start as soon as it does.',
            start_failed: 'The widget could not start, but its HTML is still in the document. Reopen the document to try again.',
            save_failed: 'Changes are not being saved. Copy your HTML so as not to lose it.',
            tools_label: 'Formatting',
            heading: 'Heading {level}',
            paragraph: 'Paragraph',
            bold: 'Bold',
            italic: 'Italic',
            strike: 'Strikethrough',
            bullet_list: 'Bulleted list',
            numbered_list: 'Numbered list',
            list_item: 'List item',
            image: 'Image',
            link: 'Link',
            enter_title: 'Enter your title here...',
            text_to_link: 'Your text to link',
            alt_text: 'Alternative text'
        },
        fr: {
            mode_label: 'Affichage',
            code: 'Code',
            preview: 'Aperçu',
            back_to_page: 'Revenir à ma page',
            open: 'Ouvrir',
            open_file: 'Ouvrir un fichier HTML',
            placeholder: 'Écrivez du HTML ici, ou ouvrez un fichier.',
            empty_preview: 'Rien à afficher pour l\'instant',
            empty_hint: 'Écrivez du code, ou ouvrez un fichier HTML.',
            file_loaded: '{name} est affiché.',
            undo: 'Annuler',
            not_html: 'Ce fichier n\'est pas un fichier HTML.',
            too_large: 'Ce fichier est trop volumineux (5 Mo au maximum).',
            read_error: 'Le fichier n\'a pas pu être lu.',
            empty_file: 'Ce fichier est vide.',
            paste_too_large: 'Rien n\'a été collé, car le HTML dépasserait 5 Mo.',
            no_openboard: 'OpenBoard ne répond pas encore. Le widget démarrera dès qu\'il répondra.',
            start_failed: 'Le widget n\'a pas pu démarrer, mais son HTML reste dans le document. Rouvrez le document pour réessayer.',
            save_failed: 'Les modifications ne s\'enregistrent pas. Copiez votre HTML pour ne pas le perdre.',
            tools_label: 'Mise en forme',
            heading: 'Titre {level}',
            paragraph: 'Paragraphe',
            bold: 'Gras',
            italic: 'Italique',
            strike: 'Barré',
            bullet_list: 'Liste à puces',
            numbered_list: 'Liste numérotée',
            list_item: 'Élément de liste',
            image: 'Image',
            link: 'Lien',
            enter_title: 'Écrivez votre titre ici...',
            text_to_link: 'Votre texte à lier',
            alt_text: 'Texte alternatif'
        },
        ru: {
            mode_label: 'Режим',
            code: 'Код',
            preview: 'Предпросмотр',
            back_to_page: 'Вернуться к моей странице',
            open: 'Открыть',
            open_file: 'Открыть HTML-файл',
            placeholder: 'Введите HTML здесь или откройте файл.',
            empty_preview: 'Пока нечего показывать',
            empty_hint: 'Введите код или откройте HTML-файл.',
            file_loaded: 'Файл {name} открыт.',
            undo: 'Отменить',
            not_html: 'Это не HTML-файл.',
            too_large: 'Файл слишком большой (не более 5 МБ).',
            read_error: 'Не удалось прочитать файл.',
            empty_file: 'Этот файл пуст.',
            paste_too_large: 'Ничего не вставлено: размер HTML превысил бы 5 МБ.',
            no_openboard: 'OpenBoard пока не отвечает. Виджет запустится, как только он ответит.',
            start_failed: 'Не удалось запустить виджет, но его HTML сохранён в документе. Откройте документ заново, чтобы повторить попытку.',
            save_failed: 'Изменения не сохраняются. Скопируйте HTML, чтобы не потерять его.',
            tools_label: 'Форматирование',
            heading: 'Заголовок {level}',
            paragraph: 'Абзац',
            bold: 'Полужирный',
            italic: 'Курсив',
            strike: 'Зачёркнутый',
            bullet_list: 'Маркированный список',
            numbered_list: 'Нумерованный список',
            list_item: 'Элемент списка',
            image: 'Изображение',
            link: 'Ссылка',
            enter_title: 'Введите Ваш заголовок...',
            text_to_link: 'Текст ссылки',
            alt_text: 'Альтернативный текст'
        },
        sk: {
            mode_label: 'Zobrazenie',
            code: 'Kód',
            preview: 'Ukážka',
            back_to_page: 'Späť na moju stránku',
            open: 'Otvoriť',
            open_file: 'Otvoriť súbor HTML',
            placeholder: 'Sem napíšte HTML alebo otvorte súbor.',
            empty_preview: 'Zatiaľ nie je čo zobraziť',
            empty_hint: 'Napíšte kód alebo otvorte súbor HTML.',
            file_loaded: 'Súbor {name} je zobrazený.',
            undo: 'Vrátiť späť',
            not_html: 'Tento súbor nie je súbor HTML.',
            too_large: 'Súbor je príliš veľký (najviac 5 MB).',
            read_error: 'Súbor sa nepodarilo prečítať.',
            empty_file: 'Tento súbor je prázdny.',
            paste_too_large: 'Nič sa nevložilo: kód HTML by presiahol 5 MB.',
            no_openboard: 'OpenBoard zatiaľ neodpovedá. Widget sa spustí hneď, ako odpovie.',
            start_failed: 'Widget sa nepodarilo spustiť, ale jeho HTML zostáva v dokumente. Otvorte dokument znova a skúste to ešte raz.',
            save_failed: 'Zmeny sa neukladajú. Skopírujte si HTML, aby ste oň neprišli.',
            tools_label: 'Formátovanie',
            heading: 'Nadpis {level}',
            paragraph: 'Odsek',
            bold: 'Tučné',
            italic: 'Kurzíva',
            strike: 'Prečiarknuté',
            bullet_list: 'Odrážkový zoznam',
            numbered_list: 'Číslovaný zoznam',
            list_item: 'Položka zoznamu',
            image: 'Obrázok',
            link: 'Odkaz',
            enter_title: 'Sem napíšte názov...',
            text_to_link: 'Text odkazu',
            alt_text: 'Alternatívny text'
        }
    };

    let language = FALLBACK_LANGUAGE;

    /**
     * Selects the interface language.
     * @param {string} locale Locale such as "fr_CH" or "en-GB"; only the language part is used.
     * @returns {string} The language actually in use.
     */
    function setLanguage(locale) {
        const code = String(locale || '').slice(0, 2).toLowerCase();
        language = STRINGS[code] ? code : FALLBACK_LANGUAGE;
        return language;
    }

    /**
     * Returns a text in the current language.
     * @param {string} key Key of the text.
     * @param {Object<string, string|number>} [values] Replacements for `{name}` placeholders.
     * @returns {string}
     */
    function t(key, values) {
        const text = STRINGS[language][key] || STRINGS[FALLBACK_LANGUAGE][key] || key;
        return text.replace(/\{(\w+)\}/g, function (match, name) {
            return values && name in values ? String(values[name]) : match;
        });
    }

    /**
     * Fills the texts declared in the markup:
     * `data-i18n` (content), `data-i18n-label` (accessible name, and tooltip
     * of a button), `data-i18n-title` and `data-i18n-placeholder`.
     * @param {ParentNode} root
     */
    function translate(root) {
        root.querySelectorAll('[data-i18n]').forEach(function (element) {
            element.textContent = t(element.dataset.i18n);
        });
        root.querySelectorAll('[data-i18n-label]').forEach(function (element) {
            const label = t(element.dataset.i18nLabel);
            element.setAttribute('aria-label', label);
            // On a group or a field, a tooltip would show over all of its area.
            if (element.tagName === 'BUTTON') {
                element.title = label;
            }
        });
        root.querySelectorAll('[data-i18n-title]').forEach(function (element) {
            element.title = t(element.dataset.i18nTitle);
        });
        root.querySelectorAll('[data-i18n-placeholder]').forEach(function (element) {
            element.placeholder = t(element.dataset.i18nPlaceholder);
        });
    }

    widget.i18n = { setLanguage: setLanguage, t: t, translate: translate };
})(window.HtmlWidget = window.HtmlWidget || {});
