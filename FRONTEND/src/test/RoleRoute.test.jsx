import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'

let authValue
vi.mock('../context/AuthContext.jsx', () => ({
  useAuth: () => authValue,
}))

import RoleRoute from '../routes/RoleRoute.jsx'

describe('RoleRoute', () => {
  it('shows an explicit permission-denied state for a normal administrator', () => {
    authValue = { admin: { role: 'admin' } }
    render(
      <MemoryRouter>
        <RoleRoute><p>Super-admin content</p></RoleRoute>
      </MemoryRouter>,
    )

    expect(screen.getByRole('heading', { name: 'Permission denied' })).toBeInTheDocument()
    expect(screen.queryByText('Super-admin content')).not.toBeInTheDocument()
    expect(screen.getByText(/backend.*authorization/i)).toBeInTheDocument()
  })

  it('renders the isolated route for a super-admin', () => {
    authValue = { admin: { role: 'superadmin' } }
    render(
      <MemoryRouter>
        <RoleRoute><p>Super-admin content</p></RoleRoute>
      </MemoryRouter>,
    )

    expect(screen.getByText('Super-admin content')).toBeInTheDocument()
  })
})
