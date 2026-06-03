import i18n from 'i18next'
import { initReactI18next } from 'react-i18next'
import vi from './vi.json'
import en from './en.json'

const STORAGE_KEY = 'spendly.locale'

export function storedLocale(): string {
  return localStorage.getItem(STORAGE_KEY) || 'vi'
}

export function setStoredLocale(locale: string) {
  localStorage.setItem(STORAGE_KEY, locale)
}

i18n.use(initReactI18next).init({
  resources: {
    vi: { translation: vi },
    en: { translation: en },
  },
  lng: storedLocale(),
  fallbackLng: 'vi',
  interpolation: { escapeValue: false },
})

export default i18n
