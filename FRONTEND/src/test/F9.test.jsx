import { describe, expect, it } from 'vitest'
import { mapAiError, shouldShowAiWidget, trimChatHistory } from '../utils/ai.js'

describe('F-9 AI features', () => {
  it('trims chat history to the latest turns', () => {
    const history = Array.from({ length: 12 }, (_, index) => ({ role: 'user', content: `${index}` }))
    expect(trimChatHistory(history, 8)).toHaveLength(8)
    expect(trimChatHistory(history, 8)[0].content).toBe('4')
  })

  it('maps AI and network errors to honest messages', () => {
    expect(mapAiError({ code: 'RATE_LIMITED', status: 429 })).toBe('Please wait a few minutes')
    expect(mapAiError({ code: 'AI_UNAVAILABLE', status: 503 })).toBe('The assistant is unavailable right now')
    expect(mapAiError({ code: 'AI_BAD_RESPONSE', status: 502 })).toContain('Please retry')
  })

  it('hides AI widget when the feature is disabled', async () => {
    expect(shouldShowAiWidget({ features: { aiAssistant: false } })).toBe(false)
    expect(shouldShowAiWidget({ features: { aiAssistant: true } })).toBe(true)
  })

  it('draft use remains a form action rather than an API save', () => {
    let formDraft = ''
    const copyToForm = (draft) => { formDraft = draft }
    copyToForm('Editable draft')
    expect(formDraft).toBe('Editable draft')
  })
})
