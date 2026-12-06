import { render, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { vi, describe, expect, it, beforeEach } from 'vitest'
import WelcomePage from '../pages/WelcomePage.jsx'

vi.mock('../context/LanguageContext.jsx', () => ({
  useLanguage: () => ({ lang: 'en', setLang: vi.fn(), l: (field) => field?.en || '' }),
}))
vi.mock('../context/ThemeContext.jsx', () => ({
  useTheme: () => ({ theme: 'dark', setTheme: vi.fn() }),
}))
vi.mock('../context/SettingsContext.jsx', () => ({
  useSettings: () => ({ settings: { siteTitle: 'Sample', features: { voice: true } } }),
}))
const speak = vi.hoisted(() => vi.fn())
vi.mock('../hooks/useSpeech.js', () => ({
  useSpeech: () => ({ supported: true, speaking: false, error: '', speak, mute: vi.fn() }),
}))
vi.mock('../services/profile.js', () => ({
  getPublicProfile: () => Promise.resolve({
    data: { fullName: 'Sample Developer', headline: { en: 'Sample headline' }, introduction: { en: 'Sample introduction' } },
  }),
}))

describe('WelcomePage', () => {
  beforeEach(() => localStorage.setItem('pf_lang', 'en'))

  it('does not start speech without a visitor click', async () => {
    const { queryByText } = render(
      <MemoryRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}><WelcomePage /></MemoryRouter>,
    )
    await waitFor(() => expect(queryByText('Welcome to My Portfolio')).not.toBeNull())
    expect(speak).not.toHaveBeenCalled()
  })
})
