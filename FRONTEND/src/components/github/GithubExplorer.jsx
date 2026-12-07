import { useCallback, useEffect, useId, useMemo, useState } from 'react'
import { ExternalLink, GitFork, Github, RefreshCw, Star } from 'lucide-react'
import { getGithubProfile, getGithubRepos } from '../../services/github.js'
import { normaliseError } from '../../services/http.js'
import { Badge, Button, Card, EmptyState, ErrorState, Input, Skeleton } from '../ui/UI.jsx'
import { filterGithubRepos, githubRepoKey, sanitizeGithubProfile, sanitizeGithubRepos } from '../../utils/githubData.js'
import { t } from '../../i18n'

function errorText(error) {
  if (error?.status === 429 || error?.code === 'RATE_LIMITED') return t('github.rateLimited')
  if (error?.code === 'GITHUB_UNAVAILABLE') return t('github.unavailable')
  return error?.message || t('common.error')
}

function formatDate(value, options = { dateStyle: 'medium' }) {
  const date = new Date(value)
  return value && !Number.isNaN(date.getTime())
    ? new Intl.DateTimeFormat(undefined, options).format(date)
    : ''
}

function RepoMetadata({ repo, headingId }) {
  return (
    <Card aria-labelledby={headingId} className="mt-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 id={headingId} className="font-semibold">{repo.name}</h3>
          {repo.description ? <p className="mt-2 text-sm text-muted">{repo.description}</p> : null}
        </div>
        {repo.url ? (
          <a
            href={repo.url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-10 items-center gap-2 rounded-control border border-border px-3 py-2 text-sm font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
          >
            Open on GitHub <ExternalLink size={15} aria-hidden="true" />
          </a>
        ) : null}
      </div>
      <dl className="mt-4 grid gap-3 text-sm sm:grid-cols-2 lg:grid-cols-4">
        {repo.language ? <div><dt className="text-muted">Language</dt><dd className="mt-1 font-medium">{repo.language}</dd></div> : null}
        {repo.stars !== undefined ? <div><dt className="text-muted">Stars</dt><dd className="mt-1 inline-flex items-center gap-1 font-medium"><Star size={14} aria-hidden="true" />{repo.stars}</dd></div> : null}
        {repo.forks !== undefined ? <div><dt className="text-muted">Forks</dt><dd className="mt-1 inline-flex items-center gap-1 font-medium"><GitFork size={14} aria-hidden="true" />{repo.forks}</dd></div> : null}
        {formatDate(repo.updatedAt) ? <div><dt className="text-muted">Updated on GitHub</dt><dd className="mt-1 font-medium">{formatDate(repo.updatedAt)}</dd></div> : null}
      </dl>
    </Card>
  )
}

export default function GithubExplorer({ enabled, username, title, showIntegrationLimits = false }) {
  const explorerId = useId()
  const [state, setState] = useState({
    loading: true,
    profile: null,
    repos: [],
    profileError: null,
    reposError: null,
    lastCheckedAt: null,
  })
  const [search, setSearch] = useState('')
  const [selectedId, setSelectedId] = useState('')

  const load = useCallback(async () => {
    setState((current) => ({ ...current, loading: true, profileError: null, reposError: null }))
    const [profileResult, reposResult] = await Promise.allSettled([getGithubProfile(), getGithubRepos()])
    const profileError = profileResult.status === 'rejected' ? normaliseError(profileResult.reason) : null
    const reposError = reposResult.status === 'rejected' ? normaliseError(reposResult.reason) : null
    const repos = reposResult.status === 'fulfilled' ? sanitizeGithubRepos(reposResult.value.data) : []
    setState({
      loading: false,
      profile: profileResult.status === 'fulfilled' ? sanitizeGithubProfile(profileResult.value.data) : null,
      repos,
      profileError,
      reposError,
      lastCheckedAt: new Date().toISOString(),
    })
  }, [])

  useEffect(() => {
    if (enabled && username) void load()
  }, [enabled, username, load])

  useEffect(() => {
    if (selectedId && !state.repos.some((repo) => githubRepoKey(repo) === selectedId)) setSelectedId('')
  }, [selectedId, state.repos])

  const filteredRepos = useMemo(() => filterGithubRepos(state.repos, search), [state.repos, search])
  const selectedRepo = state.repos.find((repo) => githubRepoKey(repo) === selectedId)
  const unavailable = Boolean(state.profileError || state.reposError)
  const statusLabel = state.loading ? t('github.checking') : unavailable ? t('github.unavailable') : t('github.publicAccessAvailable')

  if (!enabled || !username) return null

  return (
    <section className="pt-8" aria-labelledby={`${explorerId}-title`}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 id={`${explorerId}-title`} className="page-title">{title || t('github.title')}</h2>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <Badge tone={unavailable ? 'danger' : state.loading ? 'warning' : 'success'}>{statusLabel}</Badge>
            <Badge tone="neutral">{t('github.readOnly')}</Badge>
            {import.meta.env.VITE_USE_MOCK === 'true' ? <Badge tone="warning">{t('github.sampleData')}</Badge> : null}
          </div>
        </div>
        <Button type="button" variant="secondary" loading={state.loading} onClick={load}>
          <RefreshCw size={16} aria-hidden="true" />{t('github.refresh')}
        </Button>
      </div>

      {state.lastCheckedAt ? (
        <p className="mt-3 text-xs text-muted" aria-live="polite">
          {t('github.lastChecked')}: {formatDate(state.lastCheckedAt, { dateStyle: 'medium', timeStyle: 'short' })}
        </p>
      ) : null}

      {state.loading && !state.lastCheckedAt ? <div className="mt-5"><Skeleton className="h-28" label={t('github.checking')} /></div> : null}
      {state.profileError ? <div className="mt-4"><ErrorState message={errorText(state.profileError)} onRetry={load} /></div> : null}
      {state.reposError ? <div className="mt-4"><ErrorState message={errorText(state.reposError)} onRetry={load} /></div> : null}

      {state.profile ? (
        <Card className="mt-5 flex items-center gap-4">
          {state.profile.avatarUrl ? <img src={state.profile.avatarUrl} alt="" width="64" height="64" loading="lazy" decoding="async" className="h-16 w-16 rounded-full" /> : <Github size={32} aria-hidden="true" className="text-accent" />}
          <div>
            <p className="font-semibold">{state.profile.name || username}</p>
            <div className="mt-1 flex flex-wrap gap-x-3 text-sm text-muted">
              {state.profile.followers !== undefined ? <span>{state.profile.followers} {t('github.followers')}</span> : null}
              {state.profile.publicRepos !== undefined ? <span>{state.profile.publicRepos} {t('github.repos')}</span> : null}
            </div>
          </div>
        </Card>
      ) : null}

      {state.repos.length > 0 ? (
        <>
          <div className="mt-5">
            <Input label={t('github.searchRepositories')} value={search} onChange={(event) => setSearch(event.target.value)} />
          </div>
          {filteredRepos.length ? (
            <ul className="mt-4 grid gap-3 md:grid-cols-2 xl:grid-cols-3">
              {filteredRepos.map((repo) => {
                const key = githubRepoKey(repo)
                return (
                  <li key={key}>
                    <button
                      type="button"
                      aria-pressed={selectedId === key}
                      onClick={() => setSelectedId(key)}
                      className={`h-full w-full rounded-card border p-4 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent ${selectedId === key ? 'border-accent bg-accent/5' : 'border-border bg-surface hover:border-accent/50'}`}
                    >
                      <span className="block font-semibold">{repo.name}</span>
                      {repo.description ? <span className="mt-2 block text-sm text-muted">{repo.description}</span> : null}
                      <span className="mt-3 flex flex-wrap gap-3 text-xs text-muted">
                        {repo.language ? <span>{repo.language}</span> : null}
                        {repo.stars !== undefined ? <span className="inline-flex items-center gap-1"><Star size={13} aria-hidden="true" />{repo.stars}</span> : null}
                        {repo.forks !== undefined ? <span className="inline-flex items-center gap-1"><GitFork size={13} aria-hidden="true" />{repo.forks}</span> : null}
                      </span>
                    </button>
                  </li>
                )
              })}
            </ul>
          ) : <div className="mt-4"><EmptyState title={t('github.noSearchResults')} /></div>}
          {selectedRepo ? <RepoMetadata repo={selectedRepo} headingId={`${explorerId}-selected-repository`} /> : null}
        </>
      ) : null}

      {!state.loading && !state.reposError && state.repos.length === 0 ? (
        <div className="mt-5"><EmptyState title={t('github.noRepositories')} /></div>
      ) : null}

      {showIntegrationLimits ? (
        <Card className="mt-5">
          <h3 className="font-semibold">{t('github.availableActions')}</h3>
          <p className="mt-2 text-sm text-muted">{t('github.integrationLimits')}</p>
          <p className="mt-2 text-sm text-muted">{t('github.lastCheckedIsNotSync')}</p>
        </Card>
      ) : null}
    </section>
  )
}
