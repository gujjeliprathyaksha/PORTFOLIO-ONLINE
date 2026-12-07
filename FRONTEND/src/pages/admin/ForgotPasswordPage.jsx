import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { Link } from 'react-router-dom'
import { forgotPassword } from '../../services/auth.js'
import { applyApiFieldErrors, normaliseError } from '../../services/http.js'
import { Button, Card, Input } from '../../components/ui/UI.jsx'
import { t } from '../../i18n'
import { Helmet } from 'react-helmet-async'

export default function ForgotPasswordPage() {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [submitted, setSubmitted] = useState(false)
  const { register, handleSubmit, setError: setFieldError, formState: { errors } } = useForm()

  const onSubmit = async ({ email }) => {
    setLoading(true)
    setError('')
    setSubmitted(false)
    try {
      await forgotPassword(email)
      setSubmitted(true)
    } catch (requestError) {
      applyApiFieldErrors(requestError, setFieldError, ['email'])
      setError(normaliseError(requestError).message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <main className="grid min-h-screen place-items-center bg-background p-4">
      <Helmet><title>Forgot password | Portfolio Online</title><meta name="robots" content="noindex,nofollow" /></Helmet>
      <Card className="w-full max-w-md">
        <h1 className="text-2xl font-bold">{t('auth.forgotPassword')}</h1>
        <form className="mt-6 space-y-4" onSubmit={handleSubmit(onSubmit)} noValidate>
          <Input label={t('auth.email')} type="email" autoComplete="email" error={errors.email?.message} {...register('email', { required: t('auth.emailRequired'), pattern: { value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/, message: t('auth.emailInvalid') } })} />
          {error ? <p role="alert" className="text-sm text-red-500">{error}</p> : null}
          {submitted ? <p role="status" className="rounded-xl border border-emerald-500/20 bg-emerald-500/10 p-3 text-sm text-emerald-500">{t('auth.forgotNeutral')}</p> : null}
          <Button type="submit" className="w-full" loading={loading}>{t('auth.sendResetLink')}</Button>
          <Link className="block text-center text-sm text-accent hover:underline" to="/admin/login">{t('auth.login')}</Link>
        </form>
      </Card>
    </main>
  )
}
