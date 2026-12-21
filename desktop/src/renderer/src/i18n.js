import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import { setRequestLanguage, setTranslator } from './api';

import en from './locales/en.json';
import it from './locales/it.json';
import es from './locales/es.json';
import de from './locales/de.json';
import fr from './locales/fr.json';
import nl from './locales/nl.json';
import pl from './locales/pl.json';
import pt from './locales/pt.json';
import { languageTag } from './languages';

i18n
  .use(initReactI18next)
  .init({
    resources: {
      en: { translation: en },
      it: { translation: it },
      es: { translation: es },
      de: { translation: de },
      fr: { translation: fr },
      nl: { translation: nl },
      pl: { translation: pl },
      pt: { translation: pt }
    },
    lng: 'it', // Default language
    fallbackLng: 'en',
    interpolation: {
      escapeValue: false
    }
  });

setTranslator((key, options) => i18n.t(key, options));
setRequestLanguage(i18n.language);
// B-40 (AUD-04): the document language follows the UI, so screen readers, hyphenation
// and native controls use the right one.
const setDocumentLanguage = (language) => {
  if (typeof document !== 'undefined' && language) document.documentElement.lang = languageTag(language) || language;
};
setDocumentLanguage(i18n.language);
// Main-process dialogs, the splash, native date fields (AUD-30) and backend responses follow the
// UI language: main keeps it for the next start, also when the user never changed it.
const tellMain = (language) => window.api?.setLanguage?.(language)?.catch?.(() => {});
i18n.on('languageChanged', (language) => {
  setDocumentLanguage(language);
  setRequestLanguage(language);
  tellMain(language);
});
if (typeof window !== 'undefined') tellMain(i18n.language);

/** Switches the interface to a language code or tag ('pt' runs as 'pt-PT', see languages.js). */
export const applyLanguage = (value) => {
  const tag = languageTag(value);
  return tag ? i18n.changeLanguage(tag) : Promise.resolve();
};

export default i18n;
