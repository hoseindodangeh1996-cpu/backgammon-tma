import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import hy from './hy.json';
import ru from './ru.json';
import en from './en.json';

export const DEFAULT_LOCALE = 'hy' as const;
export const SUPPORTED_LOCALES = ['hy', 'ru', 'en'] as const;
export type AppLocale = (typeof SUPPORTED_LOCALES)[number];

export function isSupportedLocale(value: unknown): value is AppLocale {
  return (
    typeof value === 'string' &&
    (SUPPORTED_LOCALES as readonly string[]).includes(value)
  );
}

void i18n.use(initReactI18next).init({
  resources: {
    hy: { translation: hy },
    ru: { translation: ru },
    en: { translation: en },
  },
  lng: DEFAULT_LOCALE,
  fallbackLng: DEFAULT_LOCALE,
  defaultNS: 'translation',
  interpolation: {
    escapeValue: false,
  },
  returnNull: false,
  debug: import.meta.env.DEV,
});

export { i18n };
export default i18n;
