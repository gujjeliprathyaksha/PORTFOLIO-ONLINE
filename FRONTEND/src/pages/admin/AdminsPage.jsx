import { useEffect, useState } from 'react'
import { useForm } from 'react-hook-form'
import toast from 'react-hot-toast'
import { createAdmin, getAdmins, updateAdminStatus } from '../../services/admins.js'
import { normaliseError } from '../../services/http.js'
import { Badge, Button, Card, ConfirmDialog, EmptyState, ErrorState, Input, Skeleton } from '../../components/ui/UI.jsx'
import { t } from '../../i18n'

export default function AdminsPage() {
  const [state, setState] = useState({ loading: true, data: [], error: null })
  const [pending, setPending] = useState(null)
  const [creating, setCreating] = useState(false)
  const { register, handleSubmit, reset, formState: { errors } } = useForm()

  const load = async () => {
    setState((current) => ({ ...current, loading: true, error: null }))
    try {
      const result = await getAdmins()
      setState({ loading: false, data: result.data || [], error: null })
    } catch (error) {
      setState({ loading: false, data: [], error: normaliseError(error) })
    }
  }

  useEffect(() => { load() }, [])

  const onCreate = async (values) => {
    setCreating(true)
    try {
      await createAdmin(values)
      toast.success(t('admin.createAdmin'))
      reset()
      await load()
    } catch (error) {
      toast.error(normaliseError(error).message)
    } finally {
      setCreating(false)
    }
  }

  const confirmStatus = async () => {
    try {
      await updateAdminStatus(pending.id)
      toast.success(t('admin.confirmStatusTitle'))
      setPending(null)
      await load()
    } catch (error) {
      toast.error(normaliseError(error).message)
      setPending(null)
    }
  }

  return (
    <main>
      <h1 className="page-title">{t('admin.admins')}</h1>
      <Card className="mt-6">
        <h2 className="text-lg font-semibold">{t('admin.createAdmin')}</h2>
        <form className="mt-4 grid gap-4 md:grid-cols-3" onSubmit={handleSubmit(onCreate)}>
          <Input label={t('admin.name')} error={errors.name?.message} {...register('name', { required: t('admin.nameRequired') })} />
          <Input label={t('auth.email')} type="email" error={errors.email?.message} {...register('email', { required: t('auth.emailRequired'), pattern: { value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/, message: t('auth.emailInvalid') } })} />
          <Input label={t('admin.temporaryPassword')} type="password" error={errors.password?.message} {...register('password', { required: t('auth.passwordRequired'), minLength: { value: 10, message: t('auth.passwordPolicy') } })} />
          <div className="md:col-span-3"><Button type="submit" loading={creating}>{t('admin.createAdmin')}</Button></div>
        </form>
      </Card>

      {state.loading ? <div className="mt-6"><Skeleton className="h-64" /></div> : null}
      {state.error ? <div className="mt-6"><ErrorState message={state.error.message} onRetry={load} /></div> : null}
      {!state.loading && !state.error && state.data.length === 0 ? <div className="mt-6"><EmptyState /></div> : null}
      {state.data.length > 0 ? (
        <div className="mt-6 overflow-x-auto">
          <table className="w-full border-separate border-spacing-0 text-sm">
            <thead><tr className="text-left text-muted"><th className="border-b border-border p-3">{t('admin.name')}</th><th className="border-b border-border p-3">{t('auth.email')}</th><th className="border-b border-border p-3">{t('admin.role')}</th><th className="border-b border-border p-3">{t('admin.status')}</th><th className="border-b border-border p-3"><span className="sr-only">{t('admin.status')}</span></th></tr></thead>
            <tbody>{state.data.map((account) => (
              <tr key={account.id}><td className="border-b border-border p-3 font-medium">{account.name}</td><td className="border-b border-border p-3">{account.email}</td><td className="border-b border-border p-3">{account.role}</td><td className="border-b border-border p-3"><Badge tone={account.isActive ? 'success' : 'neutral'}>{account.isActive ? t('admin.enabled') : t('admin.disabled')}</Badge></td><td className="border-b border-border p-3"><Button variant="secondary" onClick={() => setPending(account)}>{account.isActive ? t('admin.disable') : t('admin.enable')}</Button></td></tr>
            ))}</tbody>
          </table>
        </div>
      ) : null}
      <ConfirmDialog open={Boolean(pending)} title={t('admin.confirmStatusTitle')} message={t('admin.confirmStatusBody')} onClose={() => setPending(null)} onConfirm={confirmStatus} />
    </main>
  )
}
