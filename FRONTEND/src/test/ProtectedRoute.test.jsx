import { render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { vi, describe, expect, it } from 'vitest'
import ProtectedRoute from '../routes/ProtectedRoute.jsx'

vi.mock('../context/AuthContext.jsx', () => ({
  useAuth: () => ({ admin: null, initialLoading: false }),
}))

describe('ProtectedRoute', () => {
  it('redirects unauthenticated admins to login', () => {
    render(
      <MemoryRouter
        initialEntries={['/admin/dashboard']}
        future={{ v7_startTransition: true, v7_relativeSplatPath: true }}
      >
        <Routes>
          <Route element={<ProtectedRoute />}>
            <Route path="/admin/dashboard" element={<p>Protected content</p>} />
          </Route>
          <Route path="/admin/login" element={<p>Login route</p>} />
        </Routes>
      </MemoryRouter>,
    )
    expect(screen.getByText('Login route')).toBeInTheDocument()
  })
})
