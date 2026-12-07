import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { getPublicSettings } from '../services/settings.js'
import { SettingsProvider, useSettings } from '../context/SettingsContext.jsx'

vi.mock('../services/settings.js', () => ({
  getPublicSettings: vi.fn(),
}))

function SettingsProbe() {
  const { settings, error, retry } = useSettings()
  return (
    <div>
      <output>{settings?.siteTitle || 'No portfolio settings'}</output>
      {error ? <p role="alert">{error}</p> : null}
      <button type="button" onClick={retry}>Retry settings</button>
    </div>
  )
}

describe('SettingsProvider', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('does not substitute demo settings after a request failure and supports retry', async () => {
    getPublicSettings
      .mockRejectedValueOnce({
        response: {
          status: 404,
          data: { success: false, code: 'NOT_FOUND', message: 'Public settings route unavailable' },
        },
      })
      .mockResolvedValueOnce({ data: { siteTitle: 'Portfolio Online' } })

    render(
      <SettingsProvider>
        <SettingsProbe />
      </SettingsProvider>,
    )

    expect(await screen.findByRole('alert')).toHaveTextContent('Public settings route unavailable')
    expect(screen.getByText('No portfolio settings')).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Retry settings' }))
    await waitFor(() => expect(screen.getByText('Portfolio Online')).toBeInTheDocument())
    expect(getPublicSettings).toHaveBeenCalledTimes(2)
  })
})
