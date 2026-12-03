import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import en from './locales/en.json' with { type: 'json' };
import es from './locales/es.json' with { type: 'json' };

export const localeStorageKey = 'rentflow.locale';

export function readLocale(): 'es' | 'en' {
  if (typeof localStorage === 'undefined') return 'es';
  try {
    const value = localStorage.getItem(localeStorageKey);
    if (value === 'en') return 'en';
  } catch (error) {
    if (!(error instanceof DOMException)) throw error;
  }
  return 'es';
}

function applyDocumentLocale(language: string) {
  const locale = language.startsWith('en') ? 'en' : 'es';
  if (typeof document === 'undefined') return;
  document.documentElement.lang = locale;
  document.title = i18n.t('meta.title');
}

void i18n.use(initReactI18next).init({
  resources: {
    es: { translation: es },
    en: { translation: en },
  },
  lng: readLocale(),
  fallbackLng: 'es',
  supportedLngs: ['es', 'en'],
  interpolation: { escapeValue: false },
  returnNull: false,
});

i18n.on('languageChanged', (language) => {
  const locale = language.startsWith('en') ? 'en' : 'es';
  applyDocumentLocale(locale);
  if (typeof localStorage === 'undefined') return;
  try {
    localStorage.setItem(localeStorageKey, locale);
  } catch (error) {
    if (!(error instanceof DOMException)) throw error;
  }
});

applyDocumentLocale(i18n.language);

export default i18n;
