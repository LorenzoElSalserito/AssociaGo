// The languages of the interface and the manual, each named in itself so every reader finds their own.
// Order shared with LibrePM: the original five, then the others alphabetically by code.
// `tag` is what i18next runs with: dates and amounts follow it through Intl (Portuguese is the European
// variant, "1234,50 €", not the Brazilian "€ 1.234,50"); the dictionaries stay under the short code.
export const AVAILABLE_LANGUAGES = [
    { code: 'it', name: 'Italiano', tag: 'it' },
    { code: 'en', name: 'English', tag: 'en' },
    { code: 'de', name: 'Deutsch', tag: 'de' },
    { code: 'es', name: 'Español', tag: 'es' },
    { code: 'fr', name: 'Français', tag: 'fr' },
    { code: 'nl', name: 'Nederlands', tag: 'nl' },
    { code: 'pl', name: 'Polski', tag: 'pl' },
    { code: 'pt', name: 'Português', tag: 'pt-PT' },
];

export const LANGUAGE_CODES = AVAILABLE_LANGUAGES.map(language => language.code);

/** 'pt-PT' → 'pt', 'NL' → 'nl'; anything else → null. */
export function languageCode(value) {
    const base = String(value || '').trim().toLowerCase().split(/[-_]/)[0];
    return LANGUAGE_CODES.includes(base) ? base : null;
}

/** The tag i18next and Intl run with for a language code or tag: 'pt' → 'pt-PT'; unknown → null. */
export function languageTag(value) {
    const code = languageCode(value);
    return code ? AVAILABLE_LANGUAGES.find(language => language.code === code).tag : null;
}
