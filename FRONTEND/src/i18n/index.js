import en from './en.json'
import te from './te.json'
import hi from './hi.json'

export const bundled = { en, te, hi }

export function l(field, lang = localStorage.getItem('pf_lang') || 'en') {
  if (!field) return ''
  if (typeof field === 'string') return field
  return field[lang] || field.en || ''
}

export function getFallbackTranslation(key, lang = 'en', overrides = {}) {
  return overrides[key] ||
    bundled[lang]?.[key] ||
    bundled.en?.[key] ||
    key
}

export function t(key) {
  const lang = localStorage.getItem('pf_lang') || 'en'
  const overrides = window.__translationOverrides?.[lang] || {}
  return getFallbackTranslation(key, lang, overrides)
}

export function getVoiceKeywords(lang = 'en') {
  return bundled[lang]?.voiceNavigation || bundled.en.voiceNavigation || {}
}
