import { describe, expect, it, beforeEach } from 'vitest'
import { l, t, getFallbackTranslation } from '../i18n'
import { groupSkillsByCategory } from '../pages/PortfolioPage.jsx'

describe('F-2 localization and skills', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  it('falls back through LText fields', () => {
    expect(l({ en: 'English', te: 'తెలుగు' }, 'te')).toBe('తెలుగు')
    expect(l({ en: 'English' }, 'hi')).toBe('English')
    expect(l({ en: '' }, 'te')).toBe('')
  })

  it('uses bundled and English fallback chains', () => {
    expect(getFallbackTranslation('nav.about', 'te', {})).toBe('నా గురించి')
    expect(getFallbackTranslation('missing.key', 'te', {})).toBe('missing.key')
  })

  it('persists language and reads UI translations', () => {
    localStorage.setItem('pf_lang', 'hi')
    expect(t('nav.about')).toBe('परिचय')
  })

  it('groups skills by category', () => {
    const result = groupSkillsByCategory([
      { id: '1', category: 'frontend' },
      { id: '2', category: 'frontend' },
      { id: '3', category: 'backend' },
    ])
    expect(result.frontend).toHaveLength(2)
    expect(result.backend).toHaveLength(1)
  })
})
