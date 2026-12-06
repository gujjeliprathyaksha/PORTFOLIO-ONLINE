import { useEffect, useState } from 'react'
import toast from 'react-hot-toast'
import { Link } from 'react-router-dom'
import { getAdminSettings, updateAdminSettings } from '../../services/settings.js'
import { normaliseError } from '../../services/http.js'
import { Button, Card, ErrorState, Input, Select, Skeleton } from '../../components/ui/UI.jsx'
import { useSettings } from '../../context/SettingsContext.jsx'
import { useTheme } from '../../context/ThemeContext.jsx'
import { t } from '../../i18n'
import { useUnsavedChanges } from '../../hooks/useUnsavedChanges.js'
import GithubExplorer from '../../components/github/GithubExplorer.jsx'
import { getAccessibleThemePalette, hexToRgbChannels, parseRgbChannels, rgbChannelsToHex } from '../../utils/theme.js'

function savedThemeFrom(settings) {
  return {
    defaultMode: settings?.theme?.defaultMode === 'light' ? 'light' : 'dark',
    accentColor: typeof settings?.theme?.accentColor === 'string' ? settings.theme.accentColor : '129 140 248',
  }
}

function previewStyle(mode, accentColor) {
  const dark = mode === 'dark'
  const palette = getAccessibleThemePalette(accentColor, mode)
  return {
    '--background': dark ? '7 10 24' : '246 248 252',
    '--surface': dark ? '17 24 39' : '255 255 255',
    '--text': dark ? '244 247 255' : '15 23 42',
    '--muted': dark ? '148 163 184' : '100 116 139',
    '--border': dark ? '51 65 85' : '226 232 240',
    '--accent': palette.accent,
    '--on-accent': palette.onAccent,
  }
}

export default function AdminSettingsPage() {
  const [form, setForm] = useState(null)
  const [baseline, setBaseline] = useState('')
  const [savedTheme, setSavedTheme] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [saving, setSaving] = useState(false)
  const [themeError, setThemeError] = useState('')
  const [savedGithubUsername, setSavedGithubUsername] = useState('')
  const { applySavedSettings } = useSettings()
  const { setTheme: applyThemeMode } = useTheme()
  const dirty = Boolean(form && JSON.stringify(form) !== baseline)
  const themeDirty = Boolean(form && savedTheme && JSON.stringify(savedThemeFrom(form)) !== JSON.stringify(savedTheme))
  useUnsavedChanges(dirty)

  const load = async () => {
    setLoading(true)
    setError(null)
    try {
      const result = await getAdminSettings()
      setForm(result.data)
      setBaseline(JSON.stringify(result.data))
      setSavedTheme(savedThemeFrom(result.data))
      setSavedGithubUsername(typeof result.data?.githubUsername === 'string' ? result.data.githubUsername.trim() : '')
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
    if (!parseRgbChannels(form.theme?.accentColor)) {
      setThemeError('Choose a valid accent color before saving settings.')
      return
    }
    setThemeError('')
    const previousSavedMode = savedTheme?.defaultMode
    setSaving(true)
    try {
      const result = await updateAdminSettings(form)
      setForm(result.data)
      setBaseline(JSON.stringify(result.data))
      const savedThemeSettings = savedThemeFrom(result.data)
      setSavedTheme(savedThemeSettings)
      applySavedSettings(result.data)
      if (savedThemeSettings.defaultMode !== previousSavedMode) applyThemeMode(savedThemeSettings.defaultMode)
      setSavedGithubUsername(typeof result.data?.githubUsername === 'string' ? result.data.githubUsername.trim() : '')
      toast.success(t('common.save'))
    } catch (requestError) {
      toast.error(normaliseError(requestError).message)
    } finally {
      setSaving(false)
    }

  }

  if (loading) return <Skeleton className="h-96" />
  if (error) return <ErrorState message={error.message} onRetry={load} />

  const themeMode = form.theme?.defaultMode === 'light' ? 'light' : 'dark'
  const palette = getAccessibleThemePalette(form.theme?.accentColor, themeMode)

  return (
    <main>
      <h1 className="page-title">{t('admin.settings')}</h1>
      <form onSubmit={save} className="mt-6 grid gap-5">
        <Card className="grid gap-4 md:grid-cols-2">
          <Input label={t('admin.siteTitle')} value={form.siteTitle || ''} onChange={(event) => setForm((current) => ({ ...current, siteTitle: event.target.value }))} />
          <Select label={t('admin.defaultLanguage')} value={form.languages?.default || 'en'} onChange={(event) => setLanguages('default', event.target.value)}><option value="en">English</option><option value="te">Telugu</option><option value="hi">Hindi</option></Select>
          <Input label={t('admin.githubUsername')} value={form.githubUsername || ''} onChange={(event) => setForm((current) => ({ ...current, githubUsername: event.target.value }))} />
          <Input label={t('admin.contactEmail')} type="email" value={form.contactNotificationEmail || ''} onChange={(event) => setForm((current) => ({ ...current, contactNotificationEmail: event.target.value }))} />
        </Card>
        <Card>
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <h2 className="font-semibold">Portfolio theme</h2>
              <p className="mt-1 text-sm text-muted">Changes are previewed locally. The public theme changes only after you save.</p>
            </div>
            <Button
              type="button"
              variant="secondary"
              disabled={!themeDirty || saving}
              onClick={() => {
                setForm((current) => ({ ...current, theme: { ...(current.theme || {}), ...savedTheme } }))
                setThemeError('')
              }}
            >
              Reset theme draft
            </Button>
          </div>
          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <Select label={t('admin.defaultMode')} value={form.theme?.defaultMode || 'dark'} onChange={(event) => setTheme('defaultMode', event.target.value)}>
              <option value="dark">Dark</option>
              <option value="light">Light</option>
            </Select>
            <Input
              label={t('admin.accentColor')}
              type="color"
              value={rgbChannelsToHex(form.theme?.accentColor)}
              aria-invalid={Boolean(themeError)}
              onChange={(event) => {
                setTheme('accentColor', hexToRgbChannels(event.target.value))
                setThemeError('')
              }}
            />
          </div>
          <p className="mt-2 text-sm text-muted">Accent colors are adjusted from your selection to meet WCAG AA contrast in both display modes.</p>
          {themeError ? <p className="mt-2 text-sm text-danger" role="alert">{themeError}</p> : null}
          <section className="mt-5" aria-labelledby="theme-preview-heading">
            <h3 id="theme-preview-heading" className="font-semibold">Local preview</h3>
            <div
              className="mt-3 rounded-card border border-border p-5"
              data-theme-preview={themeMode}
              style={previewStyle(themeMode, form.theme?.accentColor)}
            >
              <p className="text-sm font-semibold text-accent">Portfolio owner</p>
              <p className="mt-1 text-xl font-bold text-text">A portfolio preview</p>
              <p className="mt-2 text-sm text-muted">Your selected mode and accessible accent are shown here before saving.</p>
              <span className="mt-4 inline-flex min-h-11 items-center rounded-control bg-accent px-4 py-2 text-sm font-semibold text-white">View projects</span>
            </div>
            <p className="mt-2 text-sm text-muted" role="status">
              Preview contrast: {palette.surfaceContrast.toFixed(1)}:1 for accent text and {palette.buttonTextContrast.toFixed(1)}:1 for text on the accent.
            </p>
          </section>
        </Card>
        <Card>
          <h2 className="font-semibold">Typography and section layout</h2>
          <p className="mt-2 text-sm text-muted">Typography size is currently a local visitor preference, not a saved theme setting. Section content visibility and item order are managed in their existing editors; the API does not define global section visibility or layout order.</p>
          <Link to="/admin/portfolio-builder" className="mt-3 inline-flex min-h-11 items-center text-sm font-semibold text-accent underline underline-offset-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent">Open portfolio section editors</Link>
        </Card>
        {savedGithubUsername ? (
          <div className="border-t border-border pt-6">
            {form.githubUsername?.trim() !== savedGithubUsername ? (
              <p className="mb-4 rounded-control border border-warning/30 bg-warning/5 px-4 py-3 text-sm" role="status">
                Save the edited GitHub username before refreshing. The public GitHub endpoints use the backend-saved setting.
              </p>
            ) : null}
            <GithubExplorer
              enabled
              username={savedGithubUsername}
              title="GitHub public access"
              showIntegrationLimits
            />
          </div>
        ) : (
          <Card>
            <h2 className="font-semibold">GitHub public access</h2>
            <p className="mt-2 text-sm text-muted">Enter and save a GitHub username to check public profile and repository data.</p>
            <p className="mt-2 text-sm text-muted">{t('github.integrationLimits')}</p>
          </Card>
        )}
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
