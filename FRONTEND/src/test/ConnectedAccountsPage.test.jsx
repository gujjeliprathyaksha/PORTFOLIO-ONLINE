import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const profileApi = vi.hoisted(() => ({
  getAdminProfile: vi.fn(),
  updateAdminProfile: vi.fn(),
  toastSuccess: vi.fn(),
  toastError: vi.fn(),
}))

vi.mock('../services/profile.js', () => ({
  getAdminProfile: profileApi.getAdminProfile,
  updateAdminProfile: profileApi.updateAdminProfile,
}))

vi.mock('react-hot-toast', () => ({
  default: { success: profileApi.toastSuccess, error: profileApi.toastError },
}))

import ConnectedAccountsPage from '../pages/admin/ConnectedAccountsPage.jsx'

const profile = {
  fullName: 'Portfolio owner',
  email: 'owner@example.test',
  socialLinks: [{ platform: 'github', url: 'https://github.com/owner', label: 'GitHub' }],
}

describe('ConnectedAccountsPage', () => {
  beforeEach(() => {
    profileApi.getAdminProfile.mockReset().mockResolvedValue({ data: profile })
    profileApi.updateAdminProfile.mockReset().mockImplementation(async (payload) => ({ data: { ...profile, ...payload } }))
    profileApi.toastSuccess.mockReset()
    profileApi.toastError.mockReset()
  })

  it('saves manually linked accounts through the documented profile API', async () => {
    const user = userEvent.setup()
    render(<MemoryRouter><ConnectedAccountsPage /></MemoryRouter>)

    expect(await screen.findByText('Manual link')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: /add account link/i }))
    await user.selectOptions(screen.getAllByLabelText('Platform')[1], 'linkedin')
    await user.type(screen.getAllByLabelText('Profile URL')[1], 'linkedin.com/in/owner')
    await user.click(screen.getByRole('button', { name: /save account links/i }))

    await waitFor(() => expect(profileApi.updateAdminProfile).toHaveBeenCalledOnce())
    const [payload] = profileApi.updateAdminProfile.mock.calls[0]
    expect(payload.socialLinks).toEqual([
      { platform: 'github', url: 'https://github.com/owner', label: 'GitHub' },
      { platform: 'linkedin', url: 'https://www.linkedin.com/in/owner', label: 'LinkedIn' },
    ])
    expect(profileApi.toastSuccess).toHaveBeenCalledOnce()
  })

  it('blocks invalid URLs before sending a profile update', async () => {
    render(<MemoryRouter><ConnectedAccountsPage /></MemoryRouter>)

    await screen.findByText('Manual link')
    fireEvent.change(screen.getByLabelText('Profile URL'), { target: { value: 'javascript:alert(1)' } })
    fireEvent.click(screen.getByRole('button', { name: /save account links/i }))

    expect(await screen.findAllByText(/valid HTTP or HTTPS/i)).not.toHaveLength(0)
    expect(profileApi.updateAdminProfile).not.toHaveBeenCalled()
  })
})
