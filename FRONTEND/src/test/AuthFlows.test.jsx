import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { HelmetProvider } from 'react-helmet-async'
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import LoginPage from '../pages/admin/LoginPage.jsx'
import ForgotPasswordPage from '../pages/admin/ForgotPasswordPage.jsx'
import { ChangePasswordPage, ResetPasswordPage } from '../pages/admin/PasswordPage.jsx'

const mocks = vi.hoisted(() => ({
  login: vi.fn(),
  forgotPassword: vi.fn(),
  resetPassword: vi.fn(),
  changePassword: vi.fn(),
  completePasswordChange: vi.fn(),
  admin: null,
  toastSuccess: vi.fn(),
}))

vi.mock('../context/AuthContext.jsx', () => ({
  useAuth: () => ({
    admin: mocks.admin,
    login: mocks.login,
    completePasswordChange: mocks.completePasswordChange,
  }),
}))

vi.mock('../services/auth.js', () => ({
  forgotPassword: mocks.forgotPassword,
  resetPassword: mocks.resetPassword,
  changePassword: mocks.changePassword,
}))

vi.mock('react-hot-toast', () => ({
  default: { success: mocks.toastSuccess },
}))

function LocationMarker() {
  const location = useLocation()
  return <p>Current route: {location.pathname}</p>
}

function renderAuthRoutes(initialEntry = '/admin/login') {
  return render(
    <HelmetProvider>
      <MemoryRouter
        initialEntries={[initialEntry]}
        future={{ v7_startTransition: true, v7_relativeSplatPath: true }}
      >
        <Routes>
          <Route path="/admin/login" element={<LoginPage />} />
          <Route path="/admin/forgot-password" element={<ForgotPasswordPage />} />
          <Route path="/admin/reset-password" element={<ResetPasswordPage />} />
          <Route path="/admin/change-password" element={<ChangePasswordPage />} />
          <Route path="/admin/*" element={<LocationMarker />} />
        </Routes>
      </MemoryRouter>
    </HelmetProvider>,
  )
}

describe('admin authentication flows', () => {
  beforeEach(() => {
    localStorage.setItem('pf_lang', 'en')
    mocks.admin = null
    mocks.login.mockReset()
    mocks.forgotPassword.mockReset()
    mocks.resetPassword.mockReset()
    mocks.changePassword.mockReset()
    mocks.completePasswordChange.mockReset()
    mocks.toastSuccess.mockReset()
    mocks.login.mockResolvedValue({ admin: { id: 'admin-1', mustChangePassword: false } })
    mocks.forgotPassword.mockResolvedValue(undefined)
    mocks.resetPassword.mockResolvedValue(undefined)
    mocks.changePassword.mockResolvedValue(undefined)
  })

  it('validates login fields and redirects to a safe requested admin route', async () => {
    const user = userEvent.setup()
    renderAuthRoutes('/admin/login?returnTo=%2Fadmin%2Fprojects%3Fsearch%3Ddemo')

    await user.click(screen.getByRole('button', { name: 'Sign in' }))
    expect(await screen.findByText('Email is required')).toBeInTheDocument()
    expect(screen.getByText('Password is required')).toBeInTheDocument()
    expect(mocks.login).not.toHaveBeenCalled()

    await user.type(screen.getByLabelText('Email address'), ' admin@example.com ')
    await user.type(screen.getByLabelText('Password'), 'Password123')
    await user.click(screen.getByRole('button', { name: 'Sign in' }))

    expect(await screen.findByText('Current route: /admin/projects')).toBeInTheDocument()
    expect(mocks.login).toHaveBeenCalledWith({ email: 'admin@example.com', password: 'Password123' })
  })

  it('toggles password visibility without submitting the form', async () => {
    const user = userEvent.setup()
    renderAuthRoutes()
    const password = screen.getByLabelText('Password')
    expect(password).toHaveAttribute('type', 'password')

    await user.click(screen.getByRole('button', { name: 'Show password' }))
    expect(password).toHaveAttribute('type', 'text')
    expect(screen.getByRole('button', { name: 'Hide password' })).toHaveAttribute('type', 'button')
    expect(mocks.login).not.toHaveBeenCalled()

    await user.click(screen.getByRole('button', { name: 'Hide password' }))
    expect(password).toHaveAttribute('type', 'password')
  })

  it('shows backend-disabled account errors without losing the form context', async () => {
    const user = userEvent.setup()
    mocks.login.mockRejectedValue({
      response: {
        status: 403,
        data: { success: false, code: 'ACCOUNT_DISABLED', message: 'This account is disabled', errors: [] },
      },
    })
    renderAuthRoutes()
    await user.type(screen.getByLabelText('Email address'), 'disabled@example.com')
    await user.type(screen.getByLabelText('Password'), 'Password123')
    await user.click(screen.getByRole('button', { name: 'Sign in' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('This account is disabled')
    expect(screen.getByRole('heading', { name: 'Admin sign in' })).toBeInTheDocument()
  })

  it('disables the sign-in action while the request is pending', async () => {
    const user = userEvent.setup()
    let resolveLogin
    mocks.login.mockReturnValue(new Promise((resolve) => { resolveLogin = resolve }))
    renderAuthRoutes()
    await user.type(screen.getByLabelText('Email address'), 'admin@example.com')
    await user.type(screen.getByLabelText('Password'), 'Password123')
    await user.click(screen.getByRole('button', { name: 'Sign in' }))

    expect(screen.getByRole('button', { name: 'Sign in' })).toBeDisabled()
    resolveLogin({ admin: { id: 'admin-1', mustChangePassword: false } })
    expect(await screen.findByText('Current route: /admin/dashboard')).toBeInTheDocument()
  })

  it('sends one neutral reset response and validates email before requesting it', async () => {
    const user = userEvent.setup()
    renderAuthRoutes('/admin/forgot-password')

    await user.click(screen.getByRole('button', { name: 'Send reset instructions' }))
    expect(await screen.findByText('Email is required')).toBeInTheDocument()
    expect(mocks.forgotPassword).not.toHaveBeenCalled()

    await user.type(screen.getByLabelText('Email address'), 'admin@example.com')
    await user.click(screen.getByRole('button', { name: 'Send reset instructions' }))
    expect(await screen.findByRole('status')).toHaveTextContent('If an account exists for that email')
    expect(mocks.forgotPassword).toHaveBeenCalledWith('admin@example.com')
  })

  it('does not submit reset without a token and sends a valid reset token only in the API request', async () => {
    const user = userEvent.setup()
    const { unmount } = renderAuthRoutes('/admin/reset-password')
    expect(screen.getByRole('alert')).toHaveTextContent('reset link is incomplete')
    expect(screen.getByRole('button', { name: 'Reset password' })).toBeDisabled()
    expect(mocks.resetPassword).not.toHaveBeenCalled()
    unmount()

    renderAuthRoutes('/admin/reset-password?token=mail-reset-token')
    await user.type(screen.getByLabelText('New password'), 'Password123')
    await user.type(screen.getByLabelText('Confirm password'), 'Password123')
    await user.click(screen.getByRole('button', { name: 'Reset password' }))

    await waitFor(() => expect(mocks.resetPassword).toHaveBeenCalledWith({
      token: 'mail-reset-token',
      newPassword: 'Password123',
    }))
    expect(await screen.findByRole('heading', { name: 'Admin sign in' })).toBeInTheDocument()
  })

  it('enforces password confirmation and completes mandatory onboarding after success', async () => {
    const user = userEvent.setup()
    renderAuthRoutes('/admin/change-password')
    await user.type(screen.getByLabelText('Current password'), 'Current123')
    await user.type(screen.getByLabelText('New password'), 'NewPassword123')
    await user.type(screen.getByLabelText('Confirm password'), 'Different123')
    await user.click(screen.getByRole('button', { name: 'Change password' }))

    expect(await screen.findByText('Passwords do not match')).toBeInTheDocument()
    expect(mocks.changePassword).not.toHaveBeenCalled()

    await user.clear(screen.getByLabelText('Confirm password'))
    await user.type(screen.getByLabelText('Confirm password'), 'NewPassword123')
    await user.click(screen.getByRole('button', { name: 'Change password' }))

    expect(await screen.findByText('Current route: /admin/dashboard')).toBeInTheDocument()
    expect(mocks.changePassword).toHaveBeenCalledWith({
      currentPassword: 'Current123',
      newPassword: 'NewPassword123',
    })
    expect(mocks.completePasswordChange).toHaveBeenCalledOnce()
  })

  it('routes administrators who must change passwords to onboarding after sign-in', async () => {
    const user = userEvent.setup()
    mocks.login.mockResolvedValue({ admin: { id: 'admin-1', mustChangePassword: true } })
    renderAuthRoutes('/admin/login?returnTo=%2Fadmin%2Fdashboard')
    await user.type(screen.getByLabelText('Email address'), 'admin@example.com')
    await user.type(screen.getByLabelText('Password'), 'Temporary123')
    await user.click(screen.getByRole('button', { name: 'Sign in' }))

    expect(await screen.findByLabelText('Current password')).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Change password' })).toBeInTheDocument()
  })

  it('rejects external post-login destinations', async () => {
    const user = userEvent.setup()
    renderAuthRoutes('/admin/login?returnTo=https%3A%2F%2Fexample.org')
    await user.type(screen.getByLabelText('Email address'), 'admin@example.com')
    await user.type(screen.getByLabelText('Password'), 'Password123')
    await user.click(screen.getByRole('button', { name: 'Sign in' }))

    expect(await screen.findByText('Current route: /admin/dashboard')).toBeInTheDocument()
  })

  it('shows backend field validation errors on the matching input', async () => {
    const user = userEvent.setup()
    mocks.login.mockRejectedValue({
      response: {
        status: 400,
        data: {
          success: false,
          code: 'VALIDATION_ERROR',
          message: 'Check the highlighted field',
          errors: [{ field: 'email', message: 'This email cannot sign in' }],
        },
      },
    })
    renderAuthRoutes()
    await user.type(screen.getByLabelText('Email address'), 'admin@example.com')
    await user.type(screen.getByLabelText('Password'), 'Password123')
    await user.click(screen.getByRole('button', { name: 'Sign in' }))

    expect(await screen.findByText('This email cannot sign in')).toBeInTheDocument()
    expect(screen.getByLabelText('Email address')).toHaveAttribute('aria-invalid', 'true')
  })
})
