import i18n from 'i18next';
import LanguageDetector from 'i18next-browser-languagedetector';
import { initReactI18next } from 'react-i18next';
import es from './locales/es.json';
import en from './locales/en.json';
import fr from './locales/fr.json';

export const LANGUAGES = [
  { code: 'es', label: 'Español' },
  { code: 'en', label: 'English' },
  { code: 'fr', label: 'Français' },
] as const;

void i18n
  .use(LanguageDetector)
  .use(initReactI18next)
  .init({
    resources: {
      es: { translation: es },
      en: { translation: en },
      fr: { translation: fr },
    },
    supportedLngs: LANGUAGES.map((l) => l.code),
    fallbackLng: 'es',
    interpolation: { escapeValue: false },
    detection: {
      // Solo localStorage: el idioma elegido persiste entre visitas y la
      // primera visita usa español (fallbackLng), sin auto-detectar el
      // idioma del navegador por encima del español por defecto.
      order: ['localStorage'],
      lookupLocalStorage: 'i18nextLng',
      caches: ['localStorage'],
    },
  });

// Mantiene el atributo lang del documento (accesibilidad).
i18n.on('languageChanged', (lng) => {
  document.documentElement.lang = lng;
});

export default i18n;
