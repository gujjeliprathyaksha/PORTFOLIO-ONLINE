import { useEffect, useState } from 'react'
import toast from 'react-hot-toast'
import { getAdminSettings, updateAdminSettings } from '../../services/settings.js'
import { normaliseError } from '../../services/http.js'
import { Button, Card, ErrorState, Input, Select, Skeleton } from '../../components/ui/UI.jsx'
import { t } from '../../i18n'
import { useUnsavedChanges } from '../../hooks/useUnsavedChanges.js'
import { getGithubRepos } from '../../services/github.js'
import { Github } from 'lucide-react'

export default function AdminSettingsPage() {
  const [form, setForm] = useState(null)
  const [baseline, setBaseline] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [saving, setSaving] = useState(false)
  const [preview, setPreview] = useState({ loading: false, data: [], error: null })
  const dirty = Boolean(form && JSON.stringify(form) !== baseline)
  useUnsavedChanges(dirty)

  const load = async () => {
    setLoading(true)
    setError(null)
    try {
      const result = await getAdminSettings()
      setForm(result.data)
      setBaseline(JSON.stringify(result.data))
    } catch (requestError) {
      setError(normaliseError(requestError))
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { load() }, [])
  const setTheme = (key, value) => setForm((current) => ({ ...current, theme: { ...(current.theme || {}), [key]: value } }))
  const setFeature = (key, value) => setForm((current) => ({ ...current, features: { ...(current.features || {}), [key]: value } }))
  const setLanguages = (key, value) => setForm((current) => ({ ...current, languages: { ...(current.languages || {}), [key]: value } }))
  const setResumeOption = (key, value) => setForm((current) => ({ ...current, resumeOptions: { ...(current.resumeOptions || {}), [key]: value } }))
  const setAiSetting = (key, value) => setForm((current) => ({ ...current, ai: { ...(current.ai || {}), [key]: value } }))

  const save = async (event) => {
    event.preventDefault()
    setSaving(true)
    try {
      const result = await updateAdminSettings(form)
      setForm(result.data)
      setBaseline(JSON.stringify(result.data))
      toast.success(t('common.save'))
    } catch (requestError) {
      toast.error(normaliseError(requestError).message)
    } finally {
      setSaving(false)
    }

  }

  const previewRepositories = async () => {
    setPreview({ loading: true, data: [], error: null })
    try {
      const result = await getGithubRepos()
      setPreview({ loading: false, data: result.data || [], error: null })
    } catch (requestError) {
      setPreview({ loading: false, data: [], error: normaliseError(requestError) })
    }
  }

  if (loading) return <Skeleton className="h-96" />
  if (error) return <ErrorState message={error.message} onRetry={load} />

  return (
    <main>
      <h1 className="page-title">{t('admin.settings')}</h1>
      <form onSubmit={save} className="mt-6 grid gap-5">
        <Card className="grid gap-4 md:grid-cols-2">
          <Input label={t('admin.siteTitle')} value={form.siteTitle || ''} onChange={(event) => setForm((current) => ({ ...current, siteTitle: event.target.value }))} />
          <Select label={t('admin.defaultLanguage')} value={form.languages?.default || 'en'} onChange={(event) => setLanguages('default', event.target.value)}><option value="en">English</option><option value="te">Telugu</option><option value="hi">Hindi</option></Select>
          <Select label={t('admin.defaultMode')} value={form.theme?.defaultMode || 'dark'} onChange={(event) => setTheme('defaultMode', event.target.value)}><option value="dark">Dark</option><option value="light">Light</option></Select>
          <Input label={t('admin.accentColor')} value={form.theme?.accentColor || ''} onChange={(event) => setTheme('accentColor', event.target.value)} />
          <Input label={t('admin.githubUsername')} value={form.githubUsername || ''} onChange={(event) => setForm((current) => ({ ...current, githubUsername: event.target.value }))} />
          <Input label={t('admin.contactEmail')} type="email" value={form.contactNotificationEmail || ''} onChange={(event) => setForm((current) => ({ ...current, contactNotificationEmail: event.target.value }))} />
        </Card>
        <Card>
          <div className="flex items-center justify-between gap-4">
            <h2 className="font-semibold"><Github className="mr-2 inline" size={18} />GitHub</h2>
            <Button type="button" variant="secondary" loading={preview.loading} onClick={previewRepositories}>{t('github.preview')}</Button>
          </div>
          {preview.error ? <p role="alert" className="mt-4 text-sm text-red-500">{preview.error.message}</p> : null}
          {preview.data.length > 0 ? <div className="mt-4 grid gap-2 md:grid-cols-2">{preview.data.map((repo) => <div key={repo.id || repo.name} className="rounded-xl border border-border p-3"><p className="font-medium">{repo.name}</p><p className="mt-1 text-xs text-muted">{repo.description}</p></div>)}</div> : null}
        </Card>
        <Card>
          <h2 className="mb-4 font-semibold">{t('admin.enabledLanguages')}</h2>
          <div className="flex gap-3">{['en', 'te', 'hi'].map((lang) => <label key={lang} className="flex items-center gap-2"><input type="checkbox" checked={(form.languages?.enabled || []).includes(lang)} onChange={(event) => setLanguages('enabled', event.target.checked ? [...(form.languages?.enabled || []), lang] : (form.languages?.enabled || []).filter((item) => item !== lang))} /><span>{lang.toUpperCase()}</span></label>)}</div>
        </Card>
        <Card>
          <h2 className="mb-4 font-semibold">{t('admin.features')}</h2>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{['blog', 'terminal', 'voice', 'github', 'aiAssistant'].map((feature) => <label key={feature} className="flex items-center gap-2"><input type="checkbox" checked={Boolean(form.features?.[feature])} onChange={(event) => setFeature(feature, event.target.checked)} /><span>{feature}</span></label>)}</div>
        </Card>
        <Card>
          <h2 className="mb-4 font-semibold">Resume options</h2>
          <div className="grid gap-4 md:grid-cols-3">
            <Select label="Default template" value={form.resumeOptions?.defaultTemplate || 'modern'} onChange={(event) => setResumeOption('defaultTemplate', event.target.value)}><option value="modern">Modern</option><option value="classic">Classic</option><option value="minimal">Minimal</option></Select>
            <label className="flex items-center gap-2"><input type="checkbox" checked={Boolean(form.resumeOptions?.showEmail)} onChange={(event) => setResumeOption('showEmail', event.target.checked)} />Show email</label>
            <label className="flex items-center gap-2"><input type="checkbox" checked={Boolean(form.resumeOptions?.showPhone)} onChange={(event) => setResumeOption('showPhone', event.target.checked)} />Show phone</label>
          </div>
        </Card>
        <Card>
          <h2 className="mb-4 font-semibold">AI settings</h2>
          <div className="grid gap-4 md:grid-cols-2">
            <Input label="Assistant name" value={form.ai?.assistantName || ''} onChange={(event) => setAiSetting('assistantName', event.target.value)} />
            <Input label="History length" type="number" min="1" max="20" value={form.ai?.historyLength ?? 8} onChange={(event) => setAiSetting('historyLength', Number(event.target.value))} />
            <div className="md:col-span-2"><label className="mb-2 block text-sm font-medium" htmlFor="ai-extra-instructions">Extra instructions</label><textarea id="ai-extra-instructions" className="min-h-28 w-full rounded-xl border border-border bg-surface px-3 py-2.5" value={form.ai?.extraInstructions || ''} onChange={(event) => setAiSetting('extraInstructions', event.target.value)} /></div>
          </div>
        </Card>
        <div><Button type="submit" loading={saving}>{t('common.save')}</Button></div>
      </form>
    </main>
  )
}
