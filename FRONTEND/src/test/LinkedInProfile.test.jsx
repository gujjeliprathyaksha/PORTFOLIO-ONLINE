import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter, RouterProvider } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { normalizeLinkedInProfileUrl } from '../utils/linkedin.js'

const mocks = vi.hoisted(() => ({
  getAdminProfile: vi.fn(),
  updateAdminProfile: vi.fn(),
  toastSuccess: vi.fn(),
  toastError: vi.fn(),
}))

vi.mock('../services/profile.js', () => ({
  getAdminProfile: mocks.getAdminProfile,
  updateAdminProfile: mocks.updateAdminProfile,
}))

vi.mock('react-hot-toast', () => ({
  default: { success: mocks.toastSuccess, error: mocks.toastError },
}))

vi.mock('../components/uploads/ImageUploader.jsx', () => ({ default: () => null }))
vi.mock('../components/admin/HistoryButton.jsx', () => ({ default: () => null }))

import AdminProfilePage from '../pages/admin/AdminProfilePage.jsx'

const profile = {
  fullName: 'Sample Developer',
  headline: { en: 'Frontend developer' },
  introduction: { en: 'Profile introduction' },
  careerObjective: { en: 'Build accessible products' },
  summary: { en: 'Product-focused developer' },
  location: 'Remote',
  languagesKnown: ['English'],
  email: 'sample@example.com',
  phone: '',
  photo: null,
  socialLinks: [{ platform: 'github', url: 'https://github.com/sample', label: 'GitHub' }],
}

function renderProfileEditor() {
  const router = createMemoryRouter([
    { path: '/admin/profile', element: <AdminProfilePage /> },
  ], { initialEntries: ['/admin/profile'] })
  return render(<RouterProvider router={router} />)
}

describe('LinkedIn profile entry', () => {
  beforeEach(() => {
    localStorage.setItem('pf_lang', 'en')
    mocks.getAdminProfile.mockReset().mockResolvedValue({ data: profile })
    mocks.updateAdminProfile.mockReset().mockImplementation(async (payload) => ({
      data: { ...profile, ...payload },
    }))
    mocks.toastSuccess.mockReset()
    mocks.toastError.mockReset()
  })

  it('normalizes public LinkedIn profile URLs and rejects non-profile or deceptive hosts', () => {
    expect(normalizeLinkedInProfileUrl('linkedin.com/in/sample-user?trk=profile').url)
      .toBe('https://www.linkedin.com/in/sample-user')
    expect(normalizeLinkedInProfileUrl('https://linkedin.com/company/example').error)
      .toBe('linkedin.urlInvalid')
    expect(normalizeLinkedInProfileUrl('https://linkedin.com.evil.example/in/user').error)
      .toBe('linkedin.urlInvalid')
    expect(normalizeLinkedInProfileUrl('https://user:secret@linkedin.com/in/user').error)
      .toBe('linkedin.urlInvalid')
  })

  it('explains the manual-only workflow and links to the existing profile, experience, education, and skills editors', async () => {
    renderProfileEditor()

    expect(await screen.findByRole('textbox', { name: 'LinkedIn profile URL' })).toBeInTheDocument()
    expect(screen.getByText(/does not connect to or scrape LinkedIn/)).toBeInTheDocument()
    expect(screen.getByText(/Automatic import is unavailable/)).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Experience' })).toHaveAttribute('href', '/admin/experience')
    expect(screen.getByRole('link', { name: 'Education' })).toHaveAttribute('href', '/admin/education')
    expect(screen.getByRole('link', { name: 'Skills' })).toHaveAttribute('href', '/admin/skills')
    expect(screen.getByRole('textbox', { name: /Full name/ })).toHaveValue('Sample Developer')
  })

  it('blocks invalid LinkedIn URLs and saves valid URLs through the documented profile DTO', async () => {
    const user = userEvent.setup()
    renderProfileEditor()

    const url = await screen.findByRole('textbox', { name: 'LinkedIn profile URL' })
    await user.type(url, 'https://example.com/in/sample-user')
    await user.click(screen.getByRole('button', { name: 'Save' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('Enter a valid LinkedIn profile URL')
    expect(mocks.updateAdminProfile).not.toHaveBeenCalled()

    await user.clear(url)
    await user.type(url, 'linkedin.com/in/sample-user?trk=profile')
    await user.click(screen.getByRole('button', { name: 'Save' }))

    await waitFor(() => expect(mocks.updateAdminProfile).toHaveBeenCalledOnce())
    const [dto] = mocks.updateAdminProfile.mock.calls[0]
    expect(dto.socialLinks).toContainEqual({
      platform: 'linkedin',
      url: 'https://www.linkedin.com/in/sample-user',
      label: 'LinkedIn',
    })
    expect(Object.keys(dto).sort()).toEqual([
      'careerObjective', 'email', 'fullName', 'headline', 'introduction',
      'languagesKnown', 'location', 'phone', 'photo', 'socialLinks', 'summary',
    ].sort())
    expect(dto).not.toHaveProperty('linkedinAccessToken')
    expect(dto).not.toHaveProperty('linkedinImportData')
  })
})
