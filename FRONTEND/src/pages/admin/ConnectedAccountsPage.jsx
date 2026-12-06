import { useEffect, useMemo, useState } from 'react'
import { ArrowDown, ArrowUp, ExternalLink, Plus, Trash2 } from 'lucide-react'
import toast from 'react-hot-toast'
import { Link } from 'react-router-dom'
import {
  Badge, Button, Card, ErrorState, Input, Select, Skeleton,
} from '../../components/ui/UI.jsx'
import { getAdminProfile, updateAdminProfile } from '../../services/profile.js'
import { normaliseError } from '../../services/http.js'
import { toPortfolioDto } from '../../utils/portfolioDtos.js'
import { normalizeSocialLinks, socialPlatforms } from '../../utils/socialLinks.js'
import { t } from '../../i18n'

function platformLabel(platform) {
  return socialPlatforms.find((item) => item.value === platform)?.label || platform
}

function SocialAccountsEditor({ focusPlatform }) {
  const [profile, setProfile] = useState(null)
  const [socialLinks, setSocialLinks] = useState([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState(null)
  const [validationErrors, setValidationErrors] = useState([])

  const load = async () => {
    setLoading(true)
    setError(null)
    try {
      const result = await getAdminProfile()
      if (!result.data || typeof result.data !== 'object') throw new Error(t('social.profileResponseInvalid'))
      setProfile(result.data)
      setSocialLinks(Array.isArray(result.data.socialLinks) ? result.data.socialLinks : [])
      setValidationErrors([])
    } catch (requestError) {
      setError(normaliseError(requestError))
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { void load() }, [])

  const visibleLinks = useMemo(() => socialLinks
    .map((link, index) => ({ ...link, index }))
    .filter((link) => !focusPlatform || link.platform === focusPlatform), [socialLinks, focusPlatform])

  const updateLink = (index, key, value) => {
    setSocialLinks((current) => current.map((link, itemIndex) => (
      itemIndex === index ? { ...link, [key]: value } : link
    )))
    setValidationErrors([])
  }

  const addLink = () => {
    setSocialLinks((current) => [
      ...current,
      {
        platform: focusPlatform || 'website',
        url: '',
        label: focusPlatform ? platformLabel(focusPlatform) : '',
      },
    ])
    setValidationErrors([])
  }

  const removeLink = (index) => {
    setSocialLinks((current) => current.filter((_, itemIndex) => itemIndex !== index))
    setValidationErrors([])
  }

  const moveLink = (index, direction) => {
    const target = index + direction
    if (target < 0 || target >= socialLinks.length) return
    setSocialLinks((current) => {
      const next = [...current]
      ;[next[index], next[target]] = [next[target], next[index]]
      return next
    })
  }

  const save = async (event) => {
    event.preventDefault()
    const accountsToNormalize = focusPlatform
      ? socialLinks.filter((link) => link.platform === focusPlatform)
      : socialLinks
    const normalized = normalizeSocialLinks(accountsToNormalize)
    const errors = focusPlatform
      ? normalized.errors.map((item) => ({
        ...item,
        index: visibleLinks[item.index]?.index ?? item.index,
      }))
      : normalized.errors
    if (errors.length) {
      setValidationErrors(errors)
      return
    }

    setSaving(true)
    setValidationErrors([])
    try {
      let linksToSave = normalized.links
      if (focusPlatform) {
        let nextFocusedLink = 0
        linksToSave = socialLinks.flatMap((link) => {
          if (link.platform !== focusPlatform) return [link]
          const normalizedLink = normalized.links[nextFocusedLink]
          nextFocusedLink += 1
          return normalizedLink ? [normalizedLink] : []
        })
      }
      const result = await updateAdminProfile(toPortfolioDto('profile', {
        ...profile,
        socialLinks: linksToSave,
      }))
      if (!result.data || !Array.isArray(result.data.socialLinks)) {
        throw new Error(t('social.profileResponseInvalid'))
      }
      setProfile(result.data)
      setSocialLinks(result.data.socialLinks)
      toast.success(t('common.save'))
    } catch (requestError) {
      toast.error(normaliseError(requestError).message)
    } finally {
      setSaving(false)
    }
  }

  if (loading) return <Skeleton className="h-96" />
  if (error) return <ErrorState message={error.message} onRetry={() => void load()} />
  if (!profile) return null

  return (
    <main>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow">{focusPlatform ? 'Manual profile link' : 'Social profiles'}</p>
          <h1 className="mt-2 page-title">{focusPlatform === 'linkedin' ? t('linkedin.title') : t('social.connectedAccounts')}</h1>
          <p className="mt-3 max-w-3xl text-sm leading-6 text-muted">
            These are public URLs on your portfolio, not account connections. The API supports saving profile social links, but does not support OAuth, sync, account visibility, or featured-account settings.
          </p>
        </div>
        {!focusPlatform ? <Link to="/admin/github" className="inline-flex min-h-11 items-center gap-2 rounded-control border border-border px-4 py-2 text-sm font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent">GitHub public data <ExternalLink size={16} aria-hidden="true" /></Link> : null}
      </div>

      {focusPlatform === 'linkedin' ? (
        <Card className="mt-6">
          <h2 className="font-semibold">{t('linkedin.integrationUnavailable')}</h2>
          <p className="mt-2 text-sm text-muted">{t('linkedin.manualEntryDescription')}</p>
          <nav className="mt-4 flex flex-wrap gap-2" aria-label={t('linkedin.manualEntry')}>
            {[
              ['/admin/experience', t('nav.experience')],
              ['/admin/education', t('nav.education')],
              ['/admin/skills', t('admin.skills')],
            ].map(([to, label]) => (
              <Link key={to} to={to} className="inline-flex min-h-11 items-center rounded-control border border-border px-3 text-sm font-medium hover:border-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent">
                {label}
              </Link>
            ))}
          </nav>
        </Card>
      ) : null}

      <form onSubmit={save} className="mt-6">
        <Card>
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-semibold">{focusPlatform === 'linkedin' ? 'LinkedIn profile URL' : 'Public profile links'}</h2>
              <p className="mt-1 text-sm text-muted">Changes are saved to your profile only when you choose Save.</p>
            </div>
            <Button type="button" variant="secondary" onClick={addLink}>
              <Plus size={16} aria-hidden="true" />{focusPlatform ? 'Add LinkedIn URL' : 'Add account link'}
            </Button>
          </div>

          {visibleLinks.length ? (
            <div className="space-y-4">
              {visibleLinks.map((link) => {
                const validation = validationErrors.find((item) => item.index === link.index)
                return (
                  <section key={`${link.platform}-${link.index}`} className="rounded-card border border-border p-4" aria-label={`${platformLabel(link.platform)} link`}>
                    <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <Badge tone="neutral">{platformLabel(link.platform)}</Badge>
                        <Badge tone="warning">Manual link</Badge>
                      </div>
                      <div className="flex items-center gap-1">
                        {!focusPlatform ? (
                          <>
                            <Button type="button" variant="ghost" disabled={link.index === 0} onClick={() => moveLink(link.index, -1)} aria-label={`Move ${platformLabel(link.platform)} link up`}><ArrowUp size={16} aria-hidden="true" /></Button>
                            <Button type="button" variant="ghost" disabled={link.index === socialLinks.length - 1} onClick={() => moveLink(link.index, 1)} aria-label={`Move ${platformLabel(link.platform)} link down`}><ArrowDown size={16} aria-hidden="true" /></Button>
                          </>
                        ) : null}
                        <Button type="button" variant="danger" onClick={() => removeLink(link.index)} aria-label={`Remove ${platformLabel(link.platform)} link`}><Trash2 size={16} aria-hidden="true" />Remove</Button>
                      </div>
                    </div>
                    <div className="grid gap-3 md:grid-cols-[minmax(10rem,0.7fr)_minmax(14rem,1.3fr)_minmax(10rem,1fr)]">
                      {focusPlatform ? (
                        <Input label="Platform" value={platformLabel(focusPlatform)} disabled />
                      ) : (
                        <Select label="Platform" value={link.platform || 'website'} onChange={(event) => updateLink(link.index, 'platform', event.target.value)}>
                          {socialPlatforms.map(({ value, label }) => <option key={value} value={value}>{label}</option>)}
                        </Select>
                      )}
                      <Input
                        label="Profile URL"
                        type="text"
                        inputMode={link.platform === 'mail' ? 'email' : 'url'}
                        autoComplete="url"
                        value={link.platform === 'mail' ? link.url?.replace(/^mailto:/i, '') || '' : link.url || ''}
                        placeholder={link.platform === 'linkedin' ? 'https://www.linkedin.com/in/username' : 'https://'}
                        error={validation ? t(validation.error) : undefined}
                        onChange={(event) => updateLink(link.index, 'url', link.platform === 'mail' ? `mailto:${event.target.value}` : event.target.value)}
                      />
                      <Input
                        label="Display label"
                        value={link.label || ''}
                        onChange={(event) => updateLink(link.index, 'label', event.target.value)}
                      />
                    </div>
                    {validation ? <p className="mt-2 text-sm text-danger" role="alert">{t(validation.error)}</p> : null}
                  </section>
                )
              })}
            </div>
          ) : (
            <p className="rounded-control border border-dashed border-border p-5 text-sm text-muted" role="status">
              {focusPlatform ? 'No LinkedIn URL is saved yet.' : 'No public account links are saved yet.'} Add a link when you are ready.
            </p>
          )}

          {validationErrors.length ? <p className="mt-4 text-sm text-danger" role="alert">Fix the highlighted account links before saving.</p> : null}
          <div className="mt-5 flex justify-end"><Button type="submit" loading={saving}>Save account links</Button></div>
        </Card>
      </form>
    </main>
  )
}

export default function ConnectedAccountsPage() {
  return <SocialAccountsEditor />
}

export function LinkedInManagerPage() {
  return <SocialAccountsEditor focusPlatform="linkedin" />
}
