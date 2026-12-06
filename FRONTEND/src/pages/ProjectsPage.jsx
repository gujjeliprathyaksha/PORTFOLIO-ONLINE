import { useEffect, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { ExternalLink, Github } from 'lucide-react'
import { getProjects, buildProjectQuery } from '../services/projects.js'
import { normaliseError } from '../services/http.js'
import { Badge, Card, EmptyState, ErrorState, Input, Pagination, Select, Skeleton } from '../components/ui/UI.jsx'
import { useDebounce } from '../hooks/useDebounce.js'
import { useDocumentTitle } from '../hooks/useDocumentTitle.js'
import { t } from '../i18n'

export default function ProjectsPage() {
  useDocumentTitle(t('project.explorer'))
  const [searchParams, setSearchParams] = useSearchParams()
  const [search, setSearch] = useState(searchParams.get('search') || '')
  const debouncedSearch = useDebounce(search, 400)
  const [state, setState] = useState({ loading: true, data: [], meta: null, error: null })

  const filters = useMemo(() => ({
    search: debouncedSearch,
    category: searchParams.get('category') || '',
    tag: searchParams.get('technology') || '',
    featured: searchParams.get('featured') === 'true',
    page: Number(searchParams.get('page') || 1),
    limit: 10,
  }), [debouncedSearch, searchParams])

  useEffect(() => {
    setSearchParams((current) => {
      const next = new URLSearchParams(current)
      if (debouncedSearch) next.set('search', debouncedSearch)
      else next.delete('search')
      return next
    }, { replace: true })
  }, [debouncedSearch, setSearchParams])

  const load = async () => {
    setState((current) => ({ ...current, loading: true, error: null }))
    try {
      const result = await getProjects(filters)
      setState({ loading: false, data: result.data || [], meta: result.meta, error: null })
    } catch (error) {
      setState({ loading: false, data: [], meta: null, error: normaliseError(error) })
    }
  }

  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { load() }, [filters.search, filters.category, filters.tag, filters.featured, filters.page])

  const setFilter = (key, value) => {
    const next = new URLSearchParams(searchParams)
    if (value) next.set(key, value)
    else next.delete(key)
    next.set('page', '1')
    setSearchParams(next)
  }

  return (
    <main className="page-shell">
      <h1 className="page-title">{t('project.explorer')}</h1>
      <div className="mt-6 grid gap-3 md:grid-cols-[1fr_180px_180px_auto]">
        <Input label={t('project.search')} value={search} onChange={(event) => setSearch(event.target.value)} />
        <Select label={t('project.category')} value={filters.category} onChange={(event) => setFilter('category', event.target.value)}><option value="">All</option><option value="web">Web</option><option value="mobile">Mobile</option><option value="ai">AI</option></Select>
        <Select label={t('project.technology')} value={filters.tag} onChange={(event) => setFilter('technology', event.target.value)}><option value="">All</option><option value="React">React</option><option value="Node.js">Node.js</option><option value="MongoDB">MongoDB</option></Select>
        <label className="mb-1 flex h-[66px] items-end gap-2 pb-3 text-sm"><input type="checkbox" checked={filters.featured} onChange={(event) => setFilter('featured', event.target.checked ? 'true' : '')} /><span>{t('project.featured')}</span></label>
      </div>
      {state.loading ? <div className="mt-6 grid gap-4 md:grid-cols-2 lg:grid-cols-3">{[1, 2, 3].map((key) => <Skeleton key={key} className="h-72" />)}</div> : null}
      {state.error ? <div className="mt-6"><ErrorState message={state.error.message} onRetry={load} /></div> : null}
      {!state.loading && !state.error && state.data.length === 0 ? <div className="mt-6"><EmptyState /></div> : null}
      <div className="mt-6 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {state.data.map((project) => (
          <Card key={project.id} className="h-full">
            {project.screenshots?.[0]?.url ? <img src={project.screenshots[0].url} alt="" width="800" height="440" loading="lazy" decoding="async" className="h-44 w-full rounded-xl object-cover" /> : <div className="h-44 rounded-xl bg-gradient-to-br from-indigo-500/20 to-sky-400/10" />}
            <div className="mt-4 flex items-center justify-between"><Badge>{project.category || t('mock.sample')}</Badge>{project.isFeatured ? <Badge tone="warning">{t('project.featured')}</Badge> : null}</div>
            <h2 className="mt-4 text-xl font-bold">{project.title}</h2>
            <p className="mt-2 text-sm text-muted">{project.shortDescription}</p>
            <div className="mt-4 flex flex-wrap gap-2">{(project.techStack || []).slice(0, 5).map((tech) => <Badge key={tech} tone="neutral">{tech}</Badge>)}</div>
            <div className="mt-5 flex items-center justify-between"><Link className="text-sm font-semibold text-accent" to={`/projects/${project.slug}`}>{t('common.next')}</Link><div className="flex gap-2">{project.githubUrl ? <a href={project.githubUrl} target="_blank" rel="noopener noreferrer" aria-label={t('project.github')}><Github size={18} /></a> : null}{project.liveUrl ? <a href={project.liveUrl} target="_blank" rel="noopener noreferrer" aria-label={t('project.live')}><ExternalLink size={18} /></a> : null}</div></div>
          </Card>
        ))}
      </div>
      {state.meta ? <div className="mt-8"><Pagination page={state.meta.page} totalPages={state.meta.totalPages} onPageChange={(page) => setFilter('page', String(page))} /></div> : null}
      <code className="sr-only">{buildProjectQuery(filters)}</code>
    </main>
  )
}
