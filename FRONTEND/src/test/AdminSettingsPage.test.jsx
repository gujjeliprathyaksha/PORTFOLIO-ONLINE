import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const settingsApi = vi.hoisted(() => ({
  getAdminSettings: vi.fn(),
  updateAdminSettings: vi.fn(),
}))
const settingsContext = vi.hoisted(() => ({
  applySavedSettings: vi.fn(),
}))
const themeContext = vi.hoisted(() => ({
  setTheme: vi.fn(),
}))

vi.mock('../services/settings.js', () => settingsApi)
vi.mock('../context/SettingsContext.jsx', () => ({
  useSettings: () => settingsContext,
}))
vi.mock('../context/ThemeContext.jsx', () => ({
  useTheme: () => themeContext,
}))
vi.mock('../hooks/useUnsavedChanges.js', () => ({
  useUnsavedChanges: vi.fn(),
}))
vi.mock('../components/github/GithubExplorer.jsx', () => ({
  default: () => null,
}))

import AdminSettingsPage from '../pages/admin/AdminSettingsPage.jsx'

const initialSettings = {
  siteTitle: 'Sample Developer',
  languages: { enabled: ['en'], default: 'en' },
  theme: { defaultMode: 'dark', accentColor: '129 140 248' },
  features: { blog: true },
  githubUsername: '',
  contactNotificationEmail: 'sample@example.com',
  resumeOptions: { defaultTemplate: 'modern', showEmail: true, showPhone: false },
  ai: { assistantName: 'Sample Assistant', historyLength: 8, extraInstructions: '' },
}

const copySettings = () => JSON.parse(JSON.stringify(initialSettings))

function renderPage() {
  return render(<MemoryRouter><AdminSettingsPage /></MemoryRouter>)
}

describe('AdminSettingsPage theme settings', () => {
  beforeEach(() => {
    settingsApi.getAdminSettings.mockReset().mockResolvedValue({ data: copySettings() })
    settingsApi.updateAdminSettings.mockReset().mockImplementation(async (payload) => ({ data: payload }))
    settingsContext.applySavedSettings.mockClear()
    themeContext.setTheme.mockClear()
  })

  it('previews theme drafts locally and resets them to the last saved theme', async () => {
    renderPage()

    await screen.findByText('Local preview')
    const accentInput = screen.getByLabelText('Accent colour')
    fireEvent.change(accentInput, { target: { value: '#0055aa' } })
    fireEvent.change(screen.getByLabelText('Default theme mode'), { target: { value: 'light' } })

    expect(settingsApi.updateAdminSettings).not.toHaveBeenCalled()
    expect(screen.getByText('Preview contrast:', { exact: false })).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Reset theme draft' }))
    expect(screen.getByLabelText('Accent colour')).toHaveValue('#818cf8')
    expect(screen.getByLabelText('Default theme mode')).toHaveValue('dark')
  })

  it('saves only the existing settings shape and applies the saved public theme', async () => {
    renderPage()

    await screen.findByText('Local preview')
    fireEvent.change(screen.getByLabelText('Accent colour'), { target: { value: '#0055aa' } })
    fireEvent.change(screen.getByLabelText('Default theme mode'), { target: { value: 'light' } })
    fireEvent.click(screen.getByRole('button', { name: 'Save' }))

    await waitFor(() => expect(settingsApi.updateAdminSettings).toHaveBeenCalledTimes(1))
    expect(settingsApi.updateAdminSettings).toHaveBeenCalledWith(expect.objectContaining({
      theme: { defaultMode: 'light', accentColor: '0 85 170' },
    }))
    expect(settingsContext.applySavedSettings).toHaveBeenCalledWith(expect.objectContaining({
      theme: { defaultMode: 'light', accentColor: '0 85 170' },
    }))
    expect(themeContext.setTheme).toHaveBeenCalledWith('light')
  })

  it('blocks saving an invalid legacy accent value', async () => {
    settingsApi.getAdminSettings.mockResolvedValueOnce({
      data: { ...copySettings(), theme: { defaultMode: 'dark', accentColor: 'not-a-color' } },
    })
    renderPage()

    await screen.findByText('Local preview')
    fireEvent.click(screen.getByRole('button', { name: 'Save' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('Choose a valid accent color')
    expect(settingsApi.updateAdminSettings).not.toHaveBeenCalled()
  })
})
