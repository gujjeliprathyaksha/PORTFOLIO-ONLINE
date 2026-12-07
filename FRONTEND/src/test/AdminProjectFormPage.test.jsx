import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createMemoryRouter, RouterProvider } from 'react-router-dom'

const projectApi = vi.hoisted(() => ({
  getAdminProject: vi.fn(),
  createProject: vi.fn(),
  updateProject: vi.fn(),
  toastSuccess: vi.fn(),
  toastError: vi.fn(),
}))

vi.mock('../services/projects.js', () => projectApi)
vi.mock('react-hot-toast', () => ({ default: { success: projectApi.toastSuccess, error: projectApi.toastError } }))
vi.mock('../components/admin/HistoryButton.jsx', () => ({ default: () => null }))
vi.mock('../components/ai/AiDraftPanel.jsx', () => ({ default: () => null }))

import AdminProjectFormPage from '../pages/admin/AdminProjectFormPage.jsx'

const project = {
  id: 'project-1',
  title: 'Existing project',
  shortDescription: 'Short copy',
  description: 'Project description',
  caseStudy: { en: 'Case study' },
  architecture: { en: 'Architecture' },
  slug: 'existing-project',
  category: 'web',
  techStack: ['React'],
  features: ['Accessible UI'],
  challenges: [{ challenge: 'Slow page', solution: 'Optimize assets', nestedId: 'private' }],
  screenshots: [],
  githubUrl: 'https://github.com/sample/project',
  liveUrl: 'https://example.com',
  status: 'draft',
  isFeatured: false,
  startDate: '',
  endDate: '',
  isVisible: true,
  order: 8,
  createdAt: '2026-01-01T00:00:00Z',
  internalNote: 'must not be submitted',
}

function renderProjectEditor(id = 'project-1') {
  const router = createMemoryRouter([
    { path: '/admin/projects/:id', element: <AdminProjectFormPage /> },
  ], { initialEntries: [`/admin/projects/${id}`] })
  return { ...render(<RouterProvider router={router} />), router }
}

describe('AdminProjectFormPage', () => {
  afterEach(() => vi.unstubAllGlobals())

  beforeEach(() => {
    projectApi.getAdminProject.mockReset()
    projectApi.createProject.mockReset()
    projectApi.updateProject.mockReset()
    projectApi.toastSuccess.mockReset()
    projectApi.toastError.mockReset()
    projectApi.getAdminProject.mockResolvedValue({ data: project })
    projectApi.createProject.mockResolvedValue({ data: { id: 'project-created' } })
    projectApi.updateProject.mockResolvedValue({ data: project })
  })

  it('validates the project title before submitting', async () => {
    renderProjectEditor()
    const title = await screen.findByRole('textbox', { name: 'Name (EN)' })
    fireEvent.change(title, { target: { value: '' } })
    fireEvent.submit(title.closest('form'))

    expect(await screen.findByRole('alert')).toHaveTextContent('Enter a project title.')
    expect(projectApi.updateProject).not.toHaveBeenCalled()
  })

  it('updates publish status using only the documented project DTO', async () => {
    renderProjectEditor()
    await screen.findByRole('textbox', { name: 'Name (EN)' })
    fireEvent.change(screen.getByLabelText('Status'), { target: { value: 'published' } })
    fireEvent.click(screen.getByRole('button', { name: 'Save' }))

    await waitFor(() => expect(projectApi.updateProject).toHaveBeenCalledOnce())
    const [, dto] = projectApi.updateProject.mock.calls[0]
    expect(dto.status).toBe('published')
    expect(Object.keys(dto).sort()).toEqual([
      'architecture', 'architectureImage', 'caseStudy', 'category', 'challenges', 'description',
      'endDate', 'features', 'githubUrl', 'isFeatured', 'liveUrl', 'screenshots',
      'shortDescription', 'slug', 'startDate', 'status', 'techStack', 'title',
    ].sort())
    expect(dto).not.toHaveProperty('id')
    expect(dto).not.toHaveProperty('isVisible')
    expect(dto).not.toHaveProperty('order')
    expect(dto).not.toHaveProperty('createdAt')
    expect(dto).not.toHaveProperty('internalNote')
    expect(dto.challenges).toEqual([{ challenge: 'Slow page', solution: 'Optimize assets' }])
  })

  it('creates projects in the full editor and opens the returned project for editing', async () => {
    vi.stubGlobal('Request', class MemoryRequest {
      constructor(input, init = {}) {
        this.url = typeof input === 'string' ? input : input.url
        this.method = init.method || 'GET'
        this.headers = new Headers(init.headers)
        this.signal = init.signal
      }
    })
    const { router } = renderProjectEditor('new')
    const title = await screen.findByRole('textbox', { name: 'Name (EN)' })
    fireEvent.change(title, { target: { value: 'New Sample Project' } })
    fireEvent.click(screen.getByRole('button', { name: 'Save' }))

    await waitFor(() => expect(projectApi.createProject).toHaveBeenCalledOnce())
    const [dto] = projectApi.createProject.mock.calls[0]
    expect(dto.title).toEqual({ en: 'New Sample Project' })
    expect(dto.slug).toBe('new-sample-project')
    expect(dto.category).toBe('web')
    expect(dto).not.toHaveProperty('id')
    expect(dto).not.toHaveProperty('isVisible')
    expect(projectApi.toastError).not.toHaveBeenCalled()
    await waitFor(() => expect(router.state.location.pathname).toBe('/admin/projects/project-created'))
    await waitFor(() => expect(projectApi.getAdminProject).toHaveBeenCalledWith('project-created'))
  })

  it('normalizes the technology list and previews current project data', async () => {
    renderProjectEditor()
    await screen.findByRole('textbox', { name: 'Name (EN)' })
    fireEvent.click(screen.getByRole('tab', { name: 'Content' }))
    fireEvent.change(screen.getByRole('textbox', { name: 'Technologies (one per line)' }), {
      target: { value: 'React\nNode.js\nReact' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Save' }))

    await waitFor(() => expect(projectApi.updateProject).toHaveBeenCalledOnce())
    expect(projectApi.updateProject.mock.calls[0][1].techStack).toEqual(['React', 'Node.js'])

    fireEvent.click(screen.getByRole('tab', { name: 'Preview' }))
    expect(screen.getByRole('heading', { name: 'Existing project', level: 2 })).toBeInTheDocument()
  })

  it('rejects unsafe GitHub or demo URLs before sending a request', async () => {
    renderProjectEditor()
    await screen.findByRole('textbox', { name: 'Name (EN)' })
    fireEvent.click(screen.getByRole('tab', { name: 'Links' }))
    fireEvent.change(screen.getByRole('textbox', { name: 'GitHub URL' }), {
      target: { value: 'javascript:alert(1)' },
    })
    fireEvent.submit(screen.getByRole('textbox', { name: 'GitHub URL' }).closest('form'))

    expect(await screen.findByRole('alert')).toHaveTextContent('valid HTTP or HTTPS URLs')
    expect(projectApi.updateProject).not.toHaveBeenCalled()
  })
})
