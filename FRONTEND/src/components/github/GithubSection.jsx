import { useEffect, useState } from 'react'
import { ExternalLink, GitFork, Star } from 'lucide-react'
import { getGithubProfile, getGithubRepos } from '../../services/github.js'
import { normaliseError } from '../../services/http.js'
import { Card, ErrorState, Skeleton } from '../ui/UI.jsx'
import { t } from '../../i18n'

export default function GithubSection({ enabled, username }) {
  const [state, setState] = useState({ loading: true, profile: null, repos: [], error: null })
  const load = async () => {
    setState((current) => ({ ...current, loading: true, error: null }))
    try {
      const [profile, repos] = await Promise.all([getGithubProfile(), getGithubRepos()])
      setState({ loading: false, profile: profile.data, repos: repos.data || [], error: null })
    } catch (error) {
      setState({ loading: false, profile: null, repos: [], error: normaliseError(error) })
    }
  }
  useEffect(() => { if (enabled && username) load() }, [enabled, username])
  if (!enabled || !username) return null
  if (state.loading) return <section className="pt-16"><Skeleton className="h-64" /></section>
  if (state.error) {
    if (state.error.code === 'GITHUB_UNAVAILABLE') return <section className="pt-16"><Card><p>{t('github.unavailable')}</p><button type="button" onClick={load} className="mt-4 text-sm text-accent">{t('common.retry')}</button></Card></section>
    return <section className="pt-16"><ErrorState message={state.error.message} onRetry={load} /></section>
  }
  return (
    <section className="pt-16">
      <h2 className="page-title">{t('github.title')}</h2>
      <Card className="mt-6 flex items-center gap-4">
        {state.profile?.avatarUrl ? <img src={state.profile.avatarUrl} alt="" width="64" height="64" loading="lazy" decoding="async" className="h-16 w-16 rounded-full" /> : null}
        <div><p className="font-semibold">{state.profile?.name || username}</p><p className="mt-1 text-sm text-muted">{state.profile?.followers || 0} {t('github.followers')} · {state.profile?.publicRepos || state.repos.length} {t('github.repos')}</p></div>
      </Card>
      <div className="mt-4 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {state.repos.slice(0, 6).map((repo) => (
          <Card key={repo.id || repo.name} className="h-full">
            <div className="flex items-start justify-between gap-3"><h3 className="font-semibold">{repo.name}</h3><a href={repo.url} target="_blank" rel="noopener noreferrer" aria-label={repo.name}><ExternalLink size={16} /></a></div>
            <p className="mt-2 min-h-10 text-sm text-muted">{repo.description}</p>
            <div className="mt-4 flex items-center gap-4 text-xs text-muted"><span>{repo.language}</span><span className="inline-flex items-center gap-1"><Star size={14} />{repo.stars || 0}</span><span className="inline-flex items-center gap-1"><GitFork size={14} />{repo.forks || 0}</span></div>
          </Card>
        ))}
      </div>
    </section>
  )
}
