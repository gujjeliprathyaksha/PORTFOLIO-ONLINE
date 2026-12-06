import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const aiApi = vi.hoisted(() => ({
  chatWithAssistant: vi.fn(),
  explainProject: vi.fn(),
  generateDraft: vi.fn(),
  getCareerGuidance: vi.fn(),
}))

vi.mock('../services/ai.js', () => aiApi)
vi.mock('../context/LanguageContext.jsx', () => ({ useLanguage: () => ({ lang: 'en' }) }))

import AdminAIToolsPage from '../pages/admin/AdminAIToolsPage.jsx'

describe('AdminAIToolsPage', () => {
  beforeEach(() => {
    Object.values(aiApi).forEach((request) => request.mockReset())
    aiApi.chatWithAssistant.mockResolvedValue({ data: { reply: 'Assistant draft' } })
    aiApi.explainProject.mockResolvedValue({ data: { answer: 'Project explanation' } })
    aiApi.generateDraft.mockResolvedValue({ data: { draft: 'Generated content draft' } })
    aiApi.getCareerGuidance.mockResolvedValue({
      data: { summary: 'Guidance summary', recommendedTopics: ['Testing'], technologies: ['React'], roadmap: [{ phase: 'Step 1', description: 'Build a sample project' }] },
    })
  })

  afterEach(() => {
    vi.unstubAllGlobals()
    delete navigator.clipboard
  })

  it('uses the confirmed content draft endpoint and requires approval before copying', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined)
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText } })
    render(<AdminAIToolsPage />)
    expect(screen.getByText(/Development mock mode — AI results are sample data/)).toBeInTheDocument()

    fireEvent.change(screen.getByLabelText('Draft type'), { target: { value: 'achievement' } })
    fireEvent.change(screen.getByLabelText(/^Notes and verified facts/), { target: { value: 'Won a reviewed award' } })
    fireEvent.click(screen.getByRole('button', { name: 'Generate draft' }))

    expect(await screen.findByRole('textbox', { name: 'Editable draft' })).toHaveValue('Generated content draft')
    expect(aiApi.generateDraft).toHaveBeenCalledWith({ kind: 'achievement', notes: 'Won a reviewed award' })
    const copyButton = screen.getByRole('button', { name: 'Copy approved draft' })
    expect(copyButton).toBeDisabled()

    fireEvent.click(screen.getByLabelText(/I reviewed and approve this draft/))
    expect(copyButton).toBeEnabled()
    fireEvent.change(screen.getByRole('textbox', { name: 'Editable draft' }), { target: { value: 'Edited and reviewed draft' } })
    expect(copyButton).toBeDisabled()
    fireEvent.click(screen.getByLabelText(/I reviewed and approve this draft/))
    fireEvent.click(copyButton)

    await waitFor(() => expect(writeText).toHaveBeenCalledWith('Edited and reviewed draft'))
    expect(await screen.findByText('Approved draft copied. It has not been saved to your portfolio.')).toBeInTheDocument()
  })

  it('sends career guidance inputs to its confirmed endpoint and previews the response', async () => {
    render(<AdminAIToolsPage />)
    fireEvent.click(screen.getByRole('button', { name: /Career guidance/ }))
    fireEvent.change(screen.getByLabelText(/^Career goal/), { target: { value: 'Become a frontend developer' } })
    fireEvent.change(screen.getByLabelText('Current skills'), { target: { value: 'React, CSS\nTesting' } })
    fireEvent.change(screen.getByLabelText('Experience level'), { target: { value: 'intermediate' } })
    fireEvent.click(screen.getByRole('button', { name: 'Generate draft' }))

    expect(await screen.findByRole('textbox', { name: 'Editable draft' })).toHaveValue(
      'Guidance summary\n\nRecommended topics\n- Testing\n\nTechnologies\n- React\n\nRoadmap\n- Step 1: Build a sample project',
    )
    expect(aiApi.getCareerGuidance).toHaveBeenCalledWith({
      goal: 'Become a frontend developer',
      currentSkills: ['React', 'CSS', 'Testing'],
      experienceLevel: 'intermediate',
      language: 'en',
    })
  })

  it('uses the existing project explanation payload shape', async () => {
    render(<AdminAIToolsPage />)
    fireEvent.click(screen.getByRole('button', { name: /Project explainer/ }))
    fireEvent.change(screen.getByLabelText(/^Published project slug/), { target: { value: 'my-project' } })
    fireEvent.change(screen.getByLabelText('Project aspect'), { target: { value: 'architecture' } })
    fireEvent.click(screen.getByRole('button', { name: 'Generate draft' }))

    expect(await screen.findByRole('textbox', { name: 'Editable draft' })).toHaveValue('Project explanation')
    expect(aiApi.explainProject).toHaveBeenCalledWith({ slug: 'my-project', aspect: 'architecture', language: 'en' })
  })

  it('uses the existing assistant payload shape without persisting chat state', async () => {
    render(<AdminAIToolsPage />)
    fireEvent.click(screen.getByRole('button', { name: /Portfolio assistant/ }))
    fireEvent.change(screen.getByLabelText(/^Question about the portfolio/), { target: { value: 'Which projects are featured?' } })
    fireEvent.click(screen.getByRole('button', { name: 'Generate draft' }))

    expect(await screen.findByRole('textbox', { name: 'Editable draft' })).toHaveValue('Assistant draft')
    expect(aiApi.chatWithAssistant).toHaveBeenCalledWith({ message: 'Which projects are featured?', language: 'en', history: [] })
  })

  it('surfaces rate limits and retries with the same input', async () => {
    aiApi.generateDraft
      .mockRejectedValueOnce({ response: { status: 429, data: { success: false, code: 'RATE_LIMITED', message: 'Rate limited' } } })
      .mockResolvedValueOnce({ data: { draft: 'Retry result' } })
    render(<AdminAIToolsPage />)
    fireEvent.change(screen.getByLabelText(/^Notes and verified facts/), { target: { value: 'Reviewed facts' } })
    fireEvent.click(screen.getByRole('button', { name: 'Generate draft' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('Please wait a few minutes')
    fireEvent.click(screen.getByRole('button', { name: 'Retry' }))
    expect(await screen.findByRole('textbox', { name: 'Editable draft' })).toHaveValue('Retry result')
    expect(aiApi.generateDraft).toHaveBeenCalledTimes(2)
  })

  it('does not present an empty service response as a successful draft', async () => {
    aiApi.generateDraft.mockResolvedValue({ data: { draft: '' } })
    render(<AdminAIToolsPage />)
    fireEvent.change(screen.getByLabelText(/^Notes and verified facts/), { target: { value: 'Reviewed facts' } })
    fireEvent.click(screen.getByRole('button', { name: 'Generate draft' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('The AI service returned no result')
    expect(screen.queryByRole('textbox', { name: 'Editable draft' })).not.toBeInTheDocument()
  })
})
