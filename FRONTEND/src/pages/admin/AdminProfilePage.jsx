import { useEffect, useState } from 'react'
import toast from 'react-hot-toast'
import { getAdminProfile, updateAdminProfile } from '../../services/profile.js'
import { normaliseError } from '../../services/http.js'
import { Button, Card, ConfirmDialog, Input, Skeleton, Select, ErrorState } from '../../components/ui/UI.jsx'
import LTextField from '../../components/admin/LTextField.jsx'
import { useUnsavedChanges } from '../../hooks/useUnsavedChanges.js'
import { t } from '../../i18n'
import ImageUploader from '../../components/uploads/ImageUploader.jsx'
import HistoryButton from '../../components/admin/HistoryButton.jsx'
import { toPortfolioDto } from '../../utils/portfolioDtos.js'
import { normalizeLinkedInProfileUrl } from '../../utils/linkedin.js'
import { normalizeSocialLinks, socialPlatforms } from '../../utils/socialLinks.js'
import { Link } from 'react-router-dom'

export default function AdminProfilePage() {
  const [form, setForm] = useState(null)
  const [baseline, setBaseline] = useState('')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState(null)
  const [linkedInUrlError, setLinkedInUrlError] = useState('')
  const [socialLinkErrors, setSocialLinkErrors] = useState([])
  const dirty = Boolean(form && JSON.stringify(form) !== baseline)
  const blocker = useUnsavedChanges(dirty)
  const linkedInUrl = form?.socialLinks?.find((link) => link.platform === 'linkedin')?.url || ''

  const load = async () => {
    setLoading(true)
    setError(null)
    try {
      const result = await getAdminProfile()
      setForm(result.data)
      setBaseline(JSON.stringify(result.data))
    } catch (requestError) {
      setError(normaliseError(requestError))
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { load() }, [])

  const setField = (key, value) => setForm((current) => ({ ...current, [key]: value }))
  const setSocial = (index, key, value) => setForm((current) => ({
    ...current,
    socialLinks: (current.socialLinks || []).map((item, itemIndex) => itemIndex === index ? { ...item, [key]: value } : item),
  }))
  const setLinkedInUrl = (value) => {
    setForm((current) => {
      const links = current.socialLinks || []
      const existing = links.find((link) => link.platform === 'linkedin')
      const socialLinks = links.filter((link) => link.platform !== 'linkedin')
      if (value.trim()) socialLinks.push({ ...existing, platform: 'linkedin', url: value, label: existing?.label || 'LinkedIn' })
      return { ...current, socialLinks }
    })
    setLinkedInUrlError('')
  }

  const save = async (event) => {
    event.preventDefault()
    const linkedInUrlResult = normalizeLinkedInProfileUrl(linkedInUrl)
    if (linkedInUrlResult.error) {
      setLinkedInUrlError(t(linkedInUrlResult.error))
      return
    }
    setLinkedInUrlError('')
    const normalizedLinks = normalizeSocialLinks(form.socialLinks || [])
    if (normalizedLinks.errors.length) {
      setSocialLinkErrors(normalizedLinks.errors)
      return
    }
    setSocialLinkErrors([])
    setSaving(true)
    try {
      const result = await updateAdminProfile(toPortfolioDto('profile', {
        ...form,
        socialLinks: normalizedLinks.links.map((link) => (
          link.platform === 'linkedin' ? { ...link, url: linkedInUrlResult.url } : link
        )),
      }))
      setBaseline(JSON.stringify(result.data))
      setForm(result.data)
      toast.success(t('common.save'))
    } catch (requestError) {
      toast.error(normaliseError(requestError).message)
    } finally {
      setSaving(false)
    }
  }

  if (loading) return <Skeleton className="h-96" />
  if (error) return <ErrorState message={error.message} onRetry={load} />
  if (!form) return null

  return (
    <main>
      <h1 className="page-title">{t('admin.profile')}</h1>
      <div className="mt-3"><HistoryButton model="Profile" docId="profile" /></div>
      {dirty ? <p className="mt-3 text-sm text-amber-500">{t('admin.unsaved')}</p> : null}
      <form onSubmit={save} className="mt-6 grid gap-5">
        <Card className="grid gap-4 md:grid-cols-2">
          <Input label={t('admin.fullName')} value={form.fullName || ''} onChange={(event) => setField('fullName', event.target.value)} required />
          <Input label={t('admin.email')} type="email" value={form.email || ''} onChange={(event) => setField('email', event.target.value)} required />
          <Input label={t('admin.phone')} value={form.phone || ''} onChange={(event) => setField('phone', event.target.value)} />
          <Input label={t('admin.location')} value={form.location || ''} onChange={(event) => setField('location', event.target.value)} />
          <Input label={t('admin.languagesKnown')} value={(form.languagesKnown || []).join(', ')} onChange={(event) => setField('languagesKnown', event.target.value.split(',').map((item) => item.trim()).filter(Boolean))} />
          <div><p className="mb-2 text-sm font-medium">{t('admin.photoUrl')}</p><ImageUploader value={form.photo} onChange={(asset) => setField('photo', asset)} folder="profile" /></div>
        </Card>
        <Card className="grid gap-4">
          <LTextField label={t('admin.headline')} value={form.headline || { en: '' }} onChange={(value) => setField('headline', value)} multiline={false} />
          <LTextField label={t('admin.introduction')} value={form.introduction || { en: '' }} onChange={(value) => setField('introduction', value)} />
          <LTextField label={t('admin.careerObjective')} value={form.careerObjective || { en: '' }} onChange={(value) => setField('careerObjective', value)} />
          <LTextField label={t('admin.summary')} value={form.summary || { en: '' }} onChange={(value) => setField('summary', value)} />
        </Card>
        <Card>
          <h2 className="font-semibold">{t('linkedin.title')}</h2>
          <p className="mt-2 text-sm text-muted">{t('linkedin.integrationUnavailable')}</p>
          <Input
            className="mt-4"
            label={t('linkedin.profileUrl')}
            hint={t('linkedin.profileUrlHint')}
            error={linkedInUrlError}
            value={linkedInUrl}
            onChange={(event) => setLinkedInUrl(event.target.value)}
            onBlur={() => {
              const result = normalizeLinkedInProfileUrl(linkedInUrl)
              setLinkedInUrlError(result.error ? t(result.error) : '')
            }}
            type="text"
            inputMode="url"
            autoComplete="url"
            placeholder="https://www.linkedin.com/in/username"
          />
          <p className="mt-4 rounded-control border border-border bg-background/50 p-3 text-sm text-muted">{t('linkedin.privacy')}</p>
          <h3 className="mt-5 text-sm font-semibold">{t('linkedin.manualEntry')}</h3>
          <p className="mt-1 text-sm text-muted">{t('linkedin.manualEntryDescription')}</p>
          <nav className="mt-3 flex flex-wrap gap-2" aria-label={t('linkedin.manualEntry')}>
            {[
              ['/admin/experience', t('nav.experience')],
              ['/admin/education', t('nav.education')],
              ['/admin/skills', t('admin.skills')],
            ].map(([to, label]) => (
              <Link key={to} to={to} className="inline-flex min-h-10 items-center rounded-control border border-border px-3 text-sm font-medium hover:border-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent">
                {label}
              </Link>
            ))}
          </nav>
        </Card>
        <Card>
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div><h2 className="font-semibold">{t('admin.socialLinks')}</h2><p className="mt-1 text-sm text-muted">Manual public links only; OAuth and account sync are unavailable.</p></div>
            <div className="flex flex-wrap gap-2">
              <Link to="/admin/connected-accounts" className="inline-flex min-h-11 items-center rounded-control border border-border px-3 text-sm font-medium hover:border-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent">{t('social.connectedAccounts')}</Link>
              <Button type="button" variant="secondary" onClick={() => setField('socialLinks', [...(form.socialLinks || []), { platform: 'website', url: '', label: '' }])}>{t('admin.addLink')}</Button>
            </div>
          </div>
          {socialLinkErrors.length ? <p className="mb-4 text-sm text-danger" role="alert">Fix the highlighted social links before saving.</p> : null}
          <div className="space-y-3">
            {(form.socialLinks || []).map((link, index) => link.platform === 'linkedin' ? null : (
              <div key={index} className="grid gap-3 md:grid-cols-[180px_1fr_1fr_auto]">
                <Select label={t('admin.platform')} value={link.platform || 'website'} onChange={(event) => setSocial(index, 'platform', event.target.value)}>{socialPlatforms.map(({ value, label }) => <option key={value} value={value}>{label}</option>)}</Select>
                <Input
                  label={t('admin.url')}
                  type={link.platform === 'mail' ? 'email' : 'url'}
                  value={link.platform === 'mail' ? link.url?.replace(/^mailto:/i, '') || '' : link.url || ''}
                  onChange={(event) => setSocial(index, 'url', link.platform === 'mail' ? `mailto:${event.target.value}` : event.target.value)}
                  error={socialLinkErrors.some((item) => item.index === index) ? t(socialLinkErrors.find((item) => item.index === index).error) : undefined}
                />
                <Input label={t('admin.label')} value={link.label || ''} onChange={(event) => setSocial(index, 'label', event.target.value)} />
                <button type="button" className="mt-7 h-10 rounded-xl border border-red-500/30 px-3 text-sm text-red-500" onClick={() => setField('socialLinks', form.socialLinks.filter((_, itemIndex) => itemIndex !== index))} aria-label={t('admin.removeLink')}>{t('admin.removeLink')}</button>
              </div>
            ))}
          </div>
        </Card>
        <div><Button type="submit" loading={saving}>{t('common.save')}</Button></div>
      </form>
      <ConfirmDialog open={blocker.state === 'blocked'} title={t('admin.unsaved')} message={t('admin.unsaved')} onClose={() => blocker.reset()} onConfirm={() => blocker.proceed()} confirmLabel={t('common.confirm')} />
    </main>
  )
}
