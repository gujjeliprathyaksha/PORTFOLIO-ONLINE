import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { Eye, EyeOff } from 'lucide-react'
import { Link, Navigate, useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import toast from 'react-hot-toast'
import { useAuth } from '../../context/AuthContext.jsx'
import { applyApiFieldErrors, normaliseError } from '../../services/http.js'
import { Button, Card, Input } from '../../components/ui/UI.jsx'
import { t } from '../../i18n'
import { Helmet } from 'react-helmet-async'

const unavailableAdminPaths = ['/admin/login', '/admin/forgot-password', '/admin/reset-password']

function getAdminDestination(candidate) {
  if (typeof candidate !== 'string' || !candidate.startsWith('/admin/') || candidate.startsWith('//')) {
    return '/admin/dashboard'
  }
  try {
    const url = new URL(candidate, window.location.origin)
    if (url.origin !== window.location.origin || !url.pathname.startsWith('/admin/') || unavailableAdminPaths.includes(url.pathname)) {
      return '/admin/dashboard'
    }
    return `${url.pathname}${url.search}${url.hash}`
  } catch {
    return '/admin/dashboard'
  }
}

export default function LoginPage() {
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [serverError, setServerError] = useState('')
  const { admin, login } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [searchParams] = useSearchParams()
  const { register, handleSubmit, setError, formState: { errors } } = useForm({
    defaultValues: { email: '', password: '' },
  })
  const destination = getAdminDestination(location.state?.from || searchParams.get('returnTo'))

  const onSubmit = async (values) => {
    setLoading(true)
    setServerError('')
    try {
      const session = await login({ ...values, email: values.email.trim() })
      toast.success(session.admin.mustChangePassword ? t('auth.changePassword') : t('auth.login'))
      navigate(session.admin.mustChangePassword ? '/admin/change-password' : destination, { replace: true })
    } catch (error) {
      const normalized = normaliseError(error)
      applyApiFieldErrors(error, setError, ['email', 'password'])
      setServerError(normalized.message)
    } finally {
      setLoading(false)
    }
  }

  if (admin) {
    return <Navigate to={admin.mustChangePassword ? '/admin/change-password' : destination} replace />
  }

  return (
    <main className="grid min-h-screen place-items-center bg-background p-4">
      <Helmet><title>Admin login | Portfolio Online</title><meta name="robots" content="noindex,nofollow" /></Helmet>
      <Card className="w-full max-w-md">
        <h1 className="text-3xl font-bold">{t('auth.loginTitle')}</h1>
        <p className="mt-2 text-sm text-muted">{t('auth.accountProvisioning')}</p>
        <form className="mt-6 space-y-4" onSubmit={handleSubmit(onSubmit)} noValidate>
          <Input
            label={t('auth.email')}
            type="email"
            autoComplete="email"
            error={errors.email?.message}
            {...register('email', {
              required: t('auth.emailRequired'),
              pattern: { value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/, message: t('auth.emailInvalid') },
            })}
          />
          <div className="relative">
            <Input
              label={t('auth.password')}
              type={showPassword ? 'text' : 'password'}
              autoComplete="current-password"
              error={errors.password?.message}
              {...register('password', { required: t('auth.passwordRequired') })}
            />
            <button
              type="button"
              className="absolute right-2 top-8 grid h-10 w-10 place-items-center rounded-lg text-muted hover:text-text"
              onClick={() => setShowPassword((value) => !value)}
              aria-label={showPassword ? t('auth.hidePassword') : t('auth.showPassword')}
            >
              {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
            </button>
          </div>
          {serverError ? <p role="alert" className="rounded-xl border border-red-500/20 bg-red-500/5 p-3 text-sm text-red-500">{serverError}</p> : null}
          <Button type="submit" className="w-full" loading={loading}>{t('auth.login')}</Button>
          <Link className="block text-center text-sm text-accent hover:underline" to="/admin/forgot-password">{t('auth.forgotPassword')}</Link>
        </form>
      </Card>
    </main>
  )
}
