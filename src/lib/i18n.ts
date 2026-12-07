import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import id from '../locales/id.json';
import en from '../locales/en.json';

const savedLang = (typeof window !== 'undefined' && localStorage.getItem('dearly_lang')) || 'id';

i18n.use(initReactI18next).init({
  resources: {
    id: { translation: id },
    en: { translation: en },
  },
  lng: savedLang === 'en' ? 'en' : 'id',
  fallbackLng: 'id',
  interpolation: {
    escapeValue: false,
  },
});

export function setAppLanguage(lang: 'id' | 'en') {
  localStorage.setItem('dearly_lang', lang);
  return i18n.changeLanguage(lang);
}

export default i18n;
