const Gettext = imports.gettext;

// Translations are optional; missing locale files must never stop the extension.
const DOMAIN = 'namaz-times@ashik-maybe';

export function initTranslations(basePath) {
    try {
        Gettext.bindtextdomain(DOMAIN, basePath + '/locale');
        Gettext.textdomain(DOMAIN);
    } catch (e) {
        // Translations are optional; keep running without them.
    }
}

export function _(str) {
    try { return Gettext.dgettext(DOMAIN, str); }
    catch (e) { return str; }
}
