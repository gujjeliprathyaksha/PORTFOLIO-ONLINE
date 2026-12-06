import { useEffect, useMemo, useState } from 'react'
import toast from 'react-hot-toast'
import { bundled, t } from '../../i18n'
import { getAdminTranslations, updateAdminTranslations } from '../../services/translations.js'
import { normaliseError } from '../../services/http.js'
import { Button, Card, Input, Select, Skeleton, ErrorState } from '../../components/ui/UI.jsx'

export default function AdminTranslationsPage() {
  const [lang, setLang] = useState('en')
  const [overrides, setOverrides] = useState({})
  const [original, setOriginal] = useState({})
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState(null)

  const load = async () => {
    setLoading(true)
    setError(null)
    try {
      const result = await getAdminTranslations(lang)
      const entries = result.data?.entries || {}
      setOverrides(entries)
      setOriginal(entries)
    } catch (requestError) {
      setError(normaliseError(requestError))
    } finally {
      setLoading(false)
    }
  }

  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { load() }, [lang])
  const keys = useMemo(() => Object.keys(bundled.en), [])
  const changed = useMemo(() => Object.fromEntries(keys.filter((key) => (overrides[key] || '') !== (original[key] || '')).map((key) => [key, overrides[key] || '']).filter(([, value]) => value !== '')), [keys, overrides, original])

  const save = async () => {
    setSaving(true)
    try {
      await updateAdminTranslations(lang, changed)
      toast.success(t('common.save'))
      setOriginal(overrides)
    } catch (requestError) {
      toast.error(normaliseError(requestError).message)
    } finally {
      setSaving(false)
    }
  }

  return (
    <main>
      <div className="flex items-end justify-between gap-4"><h1 className="page-title">{t('admin.translations')}</h1><Select label={t('admin.defaultLanguage')} value={lang} onChange={(event) => setLang(event.target.value)}><option value="en">English</option><option value="te">Telugu</option><option value="hi">Hindi</option></Select></div>
      {loading ? <div className="mt-6"><Skeleton className="h-96" /></div> : null}
      {error ? <div className="mt-6"><ErrorState message={error.message} onRetry={load} /></div> : null}
      {!loading && !error ? (
        <Card className="mt-6">
          <div className="max-h-[65vh] space-y-3 overflow-y-auto pr-2">{keys.map((key) => <div key={key} className="grid gap-3 md:grid-cols-2"><div><p className="text-xs text-muted">{key}</p><p className="mt-1 text-sm">{bundled.en[key]}</p></div><Input label={t('admin.translationOverride')} value={overrides[key] ?? bundled[lang]?.[key] ?? ''} onChange={(event) => setOverrides((current) => ({ ...current, [key]: event.target.value }))} /></div>)}</div>
          <div className="mt-5"><Button onClick={save} loading={saving} disabled={Object.keys(changed).length === 0}>{t('admin.saveChanged')}</Button></div>
        </Card>
      ) : null}
    </main>
  )
}
