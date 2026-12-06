import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { Link } from 'react-router-dom'
import toast from 'react-hot-toast'
import { forgotPassword } from '../../services/auth.js'
import { normaliseError } from '../../services/http.js'
import { Button, Card, Input } from '../../components/ui/UI.jsx'
import { t } from '../../i18n'
import { Helmet } from 'react-helmet-async'

export default function ForgotPasswordPage() {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const { register, handleSubmit, formState: { errors } } = useForm()

  const onSubmit = async ({ email }) => {
    setLoading(true)
    setError('')
    try {
      await forgotPassword(email)
      toast(t('auth.forgotNeutral'))
    } catch (requestError) {
      setError(normaliseError(requestError).message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <main className="grid min-h-screen place-items-center bg-background p-4">
      <Helmet><title>Forgot password | Sample Developer</title><meta name="robots" content="noindex,nofollow" /></Helmet>
      <Card className="w-full max-w-md">
        <h1 className="text-2xl font-bold">{t('auth.forgotPassword')}</h1>
        <form className="mt-6 space-y-4" onSubmit={handleSubmit(onSubmit)}>
          <Input label={t('auth.email')} type="email" autoComplete="email" error={errors.email?.message} {...register('email', { required: t('auth.emailRequired'), pattern: { value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/, message: t('auth.emailInvalid') } })} />
          {error ? <p role="alert" className="text-sm text-red-500">{error}</p> : null}
          <Button type="submit" className="w-full" loading={loading}>{t('auth.sendResetLink')}</Button>
          <Link className="block text-center text-sm text-accent hover:underline" to="/admin/login">{t('auth.login')}</Link>
        </form>
      </Card>
    </main>
  )
}
