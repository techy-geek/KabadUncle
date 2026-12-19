import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';

import en from '../locales/en/translation.json';
import as from '../locales/as/translation.json';
import hi from '../locales/hi/translation.json';
import bn from '../locales/bn/translation.json';
import bho from '../locales/bho/translation.json';

i18n.use(initReactI18next).init({
  resources: {
    en: { translation: en },
    as: { translation: as },
    hi: { translation: hi },
    bn: { translation: bn },
    bho: { translation: bho },
  },
  lng: localStorage.getItem('lang') || 'en',
  fallbackLng: 'en',
  interpolation: { escapeValue: false },
});

export default i18n;

