import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { useNavigate, useSearchParams } from 'react-router-dom'
import toast from 'react-hot-toast'
import { changePassword, resetPassword } from '../../services/auth.js'
import { normaliseError } from '../../services/http.js'
import { Button, Card, Input } from '../../components/ui/UI.jsx'
import { t } from '../../i18n'
import { Helmet } from 'react-helmet-async'

const policy = /^(?=.*[A-Za-z])(?=.*\d).{10,}$/

export function ResetPasswordPage() {
  const [searchParams] = useSearchParams()
  const token = searchParams.get('token')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(token ? '' : t('auth.missingToken'))
  const navigate = useNavigate()
  const { register, handleSubmit, watch, formState: { errors } } = useForm()

  const onSubmit = async ({ newPassword }) => {
    if (!token) return
    setLoading(true)
    setError('')
    try {
      await resetPassword({ token, newPassword })
      toast.success(t('auth.resetPassword'))
      navigate('/admin/login', { replace: true })
    } catch (requestError) {
      setError(normaliseError(requestError).message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <PasswordForm
      title={t('auth.resetPassword')}
      loading={loading}
      error={error}
      register={register}
      watch={watch}
      errors={errors}
      onSubmit={handleSubmit(onSubmit)}
      includeCurrent={false}
    />
  )
}

export function ChangePasswordPage() {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const navigate = useNavigate()
  const { register, handleSubmit, watch, formState: { errors } } = useForm()

  const onSubmit = async ({ currentPassword, newPassword }) => {
    setLoading(true)
    setError('')
    try {
      await changePassword({ currentPassword, newPassword })
      toast.success(t('auth.changePassword'))
      navigate('/admin/dashboard', { replace: true })
    } catch (requestError) {
      setError(normaliseError(requestError).message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <PasswordForm
      title={t('auth.changePassword')}
      loading={loading}
      error={error}
      register={register}
      watch={watch}
      errors={errors}
      onSubmit={handleSubmit(onSubmit)}
      includeCurrent
    />
  )
}

function PasswordForm({ title, loading, error, register, watch, errors, onSubmit, includeCurrent }) {
  const newPassword = watch('newPassword')
  return (
    <main className="grid min-h-screen place-items-center bg-background p-4">
      <Helmet><title>{title} | Admin | Sample Developer</title><meta name="robots" content="noindex,nofollow" /></Helmet>
      <Card className="w-full max-w-md">
        <h1 className="text-2xl font-bold">{title}</h1>
        <form className="mt-6 space-y-4" onSubmit={onSubmit}>
          {includeCurrent ? <Input label={t('auth.currentPassword')} type="password" autoComplete="current-password" error={errors.currentPassword?.message} {...register('currentPassword', { required: t('auth.passwordRequired') })} /> : null}
          <Input label={t('auth.newPassword')} type="password" autoComplete="new-password" error={errors.newPassword?.message} hint={t('auth.passwordPolicy')} {...register('newPassword', { required: t('auth.passwordRequired'), pattern: { value: policy, message: t('auth.passwordPolicy') } })} />
          <Input label={t('auth.confirmPassword')} type="password" autoComplete="new-password" error={errors.confirmPassword?.message} {...register('confirmPassword', { required: t('auth.passwordRequired'), validate: (value) => value === newPassword || t('auth.passwordMismatch') })} />
          {error ? <p role="alert" className="text-sm text-red-500">{error}</p> : null}
          <Button type="submit" className="w-full" loading={loading}>{title}</Button>
        </form>
      </Card>
    </main>
  )
}
