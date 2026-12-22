import { useLayoutEffect, useState } from 'react'
import { LanguageContext, useLanguage } from './useLanguage'
import { translateHindi } from './translate'

const preference = 'pairadox_language'
const english = text => text

function initialLocale() {
  try {
    return localStorage.getItem(preference) === 'hi' ? 'hi' : 'en'
  } catch {
    return 'en'
  }
}

export function LanguageProvider({ children }) {
  const [locale, setLocale] = useState(initialLocale)
  const tr = locale === 'hi' ? translateHindi : english

  useLayoutEffect(() => {
    document.documentElement.lang = locale
    document.title = tr('Pairadox — Find your roommate')
    try {
      localStorage.setItem(preference, locale)
    } catch {
      // Language switching still works if storage is disabled.
    }
  }, [locale, tr])

  return <LanguageContext.Provider value={{ locale, setLocale, tr }}>{children}</LanguageContext.Provider>
}

export function LanguageSwitch() {
  const { locale, setLocale } = useLanguage()
  const hindi = locale === 'hi'
  const label = hindi ? 'Switch to English' : 'हिंदी में देखें'
  return (
    <button type="button" className="language-switch" lang={hindi ? 'en' : 'hi'}
      aria-label={label} title={label} onClick={() => setLocale(hindi ? 'en' : 'hi')}>
      {hindi ? 'English' : 'हिंदी'}
    </button>
  )
}
