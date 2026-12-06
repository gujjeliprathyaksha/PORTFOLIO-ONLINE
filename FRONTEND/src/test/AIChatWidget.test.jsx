import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import AIChatWidget from '../components/ai/AIChatWidget.jsx'
import { chatWithAssistant } from '../services/ai.js'

vi.mock('../services/ai.js', () => ({
  chatWithAssistant: vi.fn(),
}))

vi.mock('../context/LanguageContext.jsx', () => ({
  useLanguage: () => ({ lang: 'en' }),
}))

vi.mock('../context/SettingsContext.jsx', () => ({
  useSettings: () => ({ settings: { features: { aiAssistant: true } } }),
}))

describe('AIChatWidget', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('sends on Enter and retries the failed prompt without duplicating it', async () => {
    chatWithAssistant
      .mockRejectedValueOnce({
        response: {
          status: 503,
          data: { success: false, code: 'AI_UNAVAILABLE', message: 'Assistant unavailable' },
        },
      })
      .mockResolvedValueOnce({ data: { reply: 'Explore the projects page for current work.' } })

    render(<AIChatWidget />)
    fireEvent.click(screen.getByRole('button', { name: 'AI portfolio assistant' }))
    const question = screen.getByRole('textbox', { name: 'Question' })
    fireEvent.change(question, { target: { value: 'Which projects should I explore?' } })
    fireEvent.keyDown(question, { key: 'Enter', code: 'Enter' })

    expect(await screen.findByRole('alert')).toHaveTextContent('The assistant is unavailable right now')
    fireEvent.click(screen.getByRole('button', { name: 'Retry' }))

    expect(await screen.findByText('Explore the projects page for current work.')).toBeInTheDocument()
    await waitFor(() => expect(chatWithAssistant).toHaveBeenCalledTimes(2))
    expect(chatWithAssistant.mock.calls[1][0]).toMatchObject({
      message: 'Which projects should I explore?',
      history: [],
    })
    expect(screen.getByText('Which projects should I explore?')).toBeInTheDocument()
  })
})
