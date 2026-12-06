import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const resumeApi = vi.hoisted(() => ({
  getActiveResume: vi.fn(),
  generateResume: vi.fn(),
  trackEvent: vi.fn(),
}))

vi.mock('../services/resumes.js', () => resumeApi)
vi.mock('../services/analytics.js', () => ({ trackEvent: resumeApi.trackEvent }))

import ResumePage from '../pages/ResumePage.jsx'

describe('ResumePage', () => {
  beforeEach(() => {
    resumeApi.getActiveResume.mockReset()
    resumeApi.generateResume.mockReset()
    resumeApi.trackEvent.mockReset()
    resumeApi.getActiveResume.mockResolvedValue({
      data: { url: 'https://assets.example/resume.pdf', publicId: 'resume', resourceType: 'raw', format: 'pdf', bytes: 1200 },
    })
    resumeApi.generateResume.mockResolvedValue(new Blob(['pdf'], { type: 'application/pdf' }))
  })

  afterEach(() => {
    cleanup()
    vi.unstubAllGlobals()
  })

  it('previews the active upload and generates a PDF using the selected contract template', async () => {
    const createObjectURL = vi.fn(() => 'blob:generated-resume')
    const revokeObjectURL = vi.fn()
    render(<ResumePage />)

    expect(await screen.findByTitle('Uploaded resume preview')).toHaveAttribute('src', 'https://assets.example/resume.pdf')
    fireEvent.change(screen.getByLabelText('Template'), { target: { value: 'classic' } })
    vi.stubGlobal('URL', { createObjectURL, revokeObjectURL })
    fireEvent.click(screen.getByRole('button', { name: 'Generate preview' }))

    expect(await screen.findByTitle('Generated resume preview')).toHaveAttribute('src', 'blob:generated-resume')
    expect(resumeApi.generateResume).toHaveBeenCalledWith('classic')
    expect(createObjectURL).toHaveBeenCalledWith(expect.any(Blob))
    expect(screen.getByRole('link', { name: 'Download generated resume' })).toHaveAttribute('download', 'generated-resume.pdf')
    expect(resumeApi.getActiveResume).toHaveBeenCalledOnce()
  })
})
