import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { bundled, getFallbackTranslation } from '../i18n'
import { getTranslations } from '../services/translations.js'

const LanguageContext = createContext(null)

export function LanguageProvider({ children }) {
  const [lang, setLangState] = useState(() => localStorage.getItem('pf_lang') || '')
  const [overrides, setOverrides] = useState({})

  const setLang = useCallback((nextLang) => {
    const allowed = bundled[nextLang] ? nextLang : 'en'
    setLangState(allowed)
    localStorage.setItem('pf_lang', allowed)
  }, [])

  useEffect(() => {
    document.documentElement.lang = lang || 'en'
  }, [lang])

  useEffect(() => {
    if (!lang) {
      setOverrides({})
      window.__translationOverrides = {}
      return
    }
    let active = true
    getTranslations(lang).then((result) => {
      if (!active) return
      const entries = result.data?.entries || {}
      setOverrides(entries)
      window.__translationOverrides = { [lang]: entries }
    }).catch(() => {
      if (active) {
        setOverrides({})
        window.__translationOverrides = {}
      }
    })
    return () => { active = false }
  }, [lang])

  const t = useCallback((key) => getFallbackTranslation(key, lang || 'en', overrides), [lang, overrides])
  const l = useCallback((field) => {
    if (!field) return ''
    if (typeof field === 'string') return field
    return field[lang] || field.en || ''
  }, [lang])

  const value = useMemo(() => ({ lang: lang || 'en', setLang, t, l }), [lang, setLang, t, l])
  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>
}

export function useLanguage() {
  const context = useContext(LanguageContext)
  if (!context) throw new Error('useLanguage must be used inside LanguageProvider')
  return context
}
