import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { createMemoryRouter, RouterProvider } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const resumeApi = vi.hoisted(() => ({
  getAdminResumes: vi.fn(),
  createResume: vi.fn(),
  activateResume: vi.fn(),
  deleteResume: vi.fn(),
  toastSuccess: vi.fn(),
  toastError: vi.fn(),
}))

vi.mock('../services/resumes.js', () => resumeApi)
vi.mock('react-hot-toast', () => ({ default: { success: resumeApi.toastSuccess, error: resumeApi.toastError } }))
vi.mock('../components/uploads/ImageUploader.jsx', () => ({
  default: ({ onChange }) => <button type="button" onClick={() => onChange({ url: 'https://assets.example/resume.pdf', publicId: 'resume', resourceType: 'raw', format: 'pdf', bytes: 6 })}>Attach test PDF</button>,
}))
vi.mock('../components/ai/AiDraftPanel.jsx', () => ({ default: () => null }))

import AdminResumePage from '../pages/admin/AdminResumePage.jsx'

function renderResumePage() {
  const router = createMemoryRouter([{ path: '/admin/resume', element: <AdminResumePage /> }], { initialEntries: ['/admin/resume'] })
  return { ...render(<RouterProvider router={router} />), router }
}

describe('AdminResumePage', () => {
  beforeEach(() => {
    Object.values(resumeApi).forEach((request) => request.mockReset())
    resumeApi.getAdminResumes.mockResolvedValue({ data: [] })
    resumeApi.createResume.mockResolvedValue({ data: { id: 'resume-new' } })
    resumeApi.activateResume.mockResolvedValue({ data: null })
    resumeApi.deleteResume.mockResolvedValue({ data: null })
  })

  afterEach(() => vi.unstubAllGlobals())

  it('displays the PDF restriction and validates title and uploaded file before create', async () => {
    renderResumePage()
    await screen.findByRole('heading', { name: 'Resume' })
    expect(screen.getByText('PDF files only. Maximum file size: 10 MB.')).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Upload resume' }))
    await waitFor(() => expect(resumeApi.toastError).toHaveBeenCalledWith('Title and PDF are required'))
    expect(resumeApi.createResume).not.toHaveBeenCalled()
  })

  it('uploads a selected PDF as a new resume version and reloads the list', async () => {
    renderResumePage()
    await screen.findByRole('heading', { name: 'Resume' })
    fireEvent.click(screen.getByRole('button', { name: 'Attach test PDF' }))
    fireEvent.change(screen.getByLabelText(/^Title/), { target: { value: 'Reviewed resume' } })
    fireEvent.change(screen.getByLabelText('Version label'), { target: { value: '2026-12' } })
    fireEvent.click(screen.getByRole('button', { name: 'Upload resume' }))

    await waitFor(() => expect(resumeApi.createResume).toHaveBeenCalledWith({
      title: 'Reviewed resume',
      versionLabel: '2026-12',
      file: { url: 'https://assets.example/resume.pdf', publicId: 'resume', resourceType: 'raw', format: 'pdf', bytes: 6 },
    }))
    expect(resumeApi.getAdminResumes).toHaveBeenCalledTimes(2)
  })

  it('activates a version and shows the returned active state', async () => {
    let active = false
    resumeApi.getAdminResumes.mockImplementation(async () => ({
      data: [{ id: 'resume-2', title: 'New version', versionLabel: 'v2', isActive: active }],
    }))
    resumeApi.activateResume.mockImplementation(async () => { active = true; return { data: null } })
    renderResumePage()

    fireEvent.click(await screen.findByRole('button', { name: 'Activate' }))

    await waitFor(() => expect(resumeApi.activateResume).toHaveBeenCalledWith('resume-2'))
    expect(await screen.findByRole('button', { name: 'Active' })).toBeDisabled()
  })

  it('requires confirmation before deleting an inactive version', async () => {
    resumeApi.getAdminResumes.mockResolvedValue({
      data: [{ id: 'resume-old', title: 'Old version', versionLabel: 'v1', isActive: false }],
    })
    renderResumePage()

    fireEvent.click(await screen.findByRole('button', { name: 'Delete' }))
    expect(resumeApi.deleteResume).not.toHaveBeenCalled()
    fireEvent.click(screen.getByRole('button', { name: 'Confirm' }))

    await waitFor(() => expect(resumeApi.deleteResume).toHaveBeenCalledWith('resume-old'))
  })
})
