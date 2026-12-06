import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const adminsApi = vi.hoisted(() => ({
  getAdmins: vi.fn(),
  createAdmin: vi.fn(),
  updateAdminStatus: vi.fn(),
}))
const healthApi = vi.hoisted(() => ({
  getSystemHealth: vi.fn(),
}))

vi.mock('../services/admins.js', () => adminsApi)
vi.mock('../services/health.js', () => healthApi)

import AdminsPage from '../pages/admin/AdminsPage.jsx'

const accounts = [
  { id: 'super-1', name: 'Sample Super', email: 'super@example.com', role: 'superadmin', isActive: true },
  { id: 'admin-1', name: 'Sample Admin', email: 'admin@example.com', role: 'admin', isActive: false },
]

describe('super-admin console', () => {
  beforeEach(() => {
    adminsApi.getAdmins.mockReset().mockResolvedValue({ data: accounts })
    adminsApi.createAdmin.mockReset().mockResolvedValue({ data: {} })
    adminsApi.updateAdminStatus.mockReset().mockResolvedValue({ data: accounts[1] })
    healthApi.getSystemHealth.mockReset().mockResolvedValue({ data: { status: 'ok' } })
  })

  it('shows real account counts and documented system health', async () => {
    render(<MemoryRouter><AdminsPage /></MemoryRouter>)

    expect(await screen.findByText('Super-admin console')).toBeInTheDocument()
    expect(screen.getByText('Healthy')).toBeInTheDocument()
    expect(screen.getByText('2')).toBeInTheDocument()
    expect(screen.getByText(/Subscription plans, abuse reports, and AI usage summaries/)).toBeInTheDocument()
  })

  it('requires confirmation and sends the requested active state', async () => {
    render(<MemoryRouter><AdminsPage /></MemoryRouter>)

    fireEvent.click(await screen.findByRole('button', { name: 'Enable' }))
    expect(screen.getByText(/Enable Sample Admin/)).toBeInTheDocument()
    fireEvent.click(screen.getAllByRole('button', { name: 'Enable' }).at(-1))

    await waitFor(() => expect(adminsApi.updateAdminStatus).toHaveBeenCalledWith('admin-1'))
  })

  it('shows retry when system health fails', async () => {
    healthApi.getSystemHealth.mockRejectedValueOnce(new Error('Health check unavailable'))
    render(<MemoryRouter><AdminsPage /></MemoryRouter>)

    expect(await screen.findByText('Unavailable')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Retry' }))
    await waitFor(() => expect(healthApi.getSystemHealth).toHaveBeenCalledTimes(2))
  })
})
