import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { AuthProvider, useAuth } from '../context/AuthContext.jsx'

const requests = vi.hoisted(() => ({
  login: vi.fn(),
  refreshSession: vi.fn(),
  getCurrentAdmin: vi.fn(),
  logout: vi.fn(),
}))

vi.mock('../services/auth.js', () => ({
  login: requests.login,
  refreshSession: requests.refreshSession,
  getCurrentAdmin: requests.getCurrentAdmin,
  logout: requests.logout,
}))

function AuthProbe() {
  const { accessToken, admin, login, logout, completePasswordChange } = useAuth()
  return (
    <div>
      <button type="button" onClick={() => login({ email: 'admin@example.com', password: 'Secret12345' })}>Sign in</button>
      <button type="button" onClick={completePasswordChange}>Complete password change</button>
      <button type="button" onClick={logout}>Sign out</button>
      <output data-testid="token">{accessToken || ''}</output>
      <output data-testid="admin">{admin ? `${admin.id}:${admin.mustChangePassword}` : 'signed out'}</output>
    </div>
  )
}

describe('AuthProvider', () => {
  beforeEach(() => {
    localStorage.clear()
    sessionStorage.clear()
    requests.login.mockReset()
    requests.refreshSession.mockReset()
    requests.getCurrentAdmin.mockReset()
    requests.logout.mockReset()
    requests.login.mockResolvedValue({
      data: {
        accessToken: 'access-token-secret',
        admin: { id: 'admin-1', name: 'Admin', email: 'admin@example.com', role: 'admin', mustChangePassword: true },
      },
    })
    requests.logout.mockResolvedValue({ data: null })
  })

  it('keeps tokens in memory and never persists credentials or tokens to browser storage', async () => {
    const { container } = render(<AuthProvider><AuthProbe /></AuthProvider>)
    fireEvent.click(screen.getByRole('button', { name: 'Sign in' }))

    await waitFor(() => expect(screen.getByTestId('token')).toHaveTextContent('access-token-secret'))
    expect(container.textContent).not.toContain('Secret12345')
    expect(localStorage.length).toBe(0)
    expect(sessionStorage.length).toBe(0)
  })

  it('clears the client session after logout and completes required password onboarding', async () => {
    render(<AuthProvider><AuthProbe /></AuthProvider>)
    fireEvent.click(screen.getByRole('button', { name: 'Sign in' }))
    await waitFor(() => expect(screen.getByTestId('admin')).toHaveTextContent('admin-1:true'))

    fireEvent.click(screen.getByRole('button', { name: 'Complete password change' }))
    expect(screen.getByTestId('admin')).toHaveTextContent('admin-1:false')

    fireEvent.click(screen.getByRole('button', { name: 'Sign out' }))
    await waitFor(() => expect(screen.getByTestId('admin')).toHaveTextContent('signed out'))
    expect(screen.getByTestId('token')).toBeEmptyDOMElement()
    expect(requests.logout).toHaveBeenCalledOnce()
  })
})
