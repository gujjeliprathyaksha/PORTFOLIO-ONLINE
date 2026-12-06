import { useEffect, useState } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import { Helmet } from 'react-helmet-async'
import ReactMarkdown from 'react-markdown'
import { getBlogs, getBlog } from '../services/blogs.js'
import { normaliseError } from '../services/http.js'
import { Badge, Card, EmptyState, ErrorState, Input, Pagination, Select, Skeleton } from '../components/ui/UI.jsx'
import { useDebounce } from '../hooks/useDebounce.js'
import { useDocumentTitle } from '../hooks/useDocumentTitle.js'
import { l, t } from '../i18n'
import { trackEvent } from '../services/analytics.js'

export function BlogListPage() {
  useDocumentTitle(t('nav.blog'))
  const [searchParams, setSearchParams] = useSearchParams()
  const [search, setSearch] = useState(searchParams.get('search') || '')
  const debouncedSearch = useDebounce(search, 400)
  const category = searchParams.get('category') || ''
  const tag = searchParams.get('tag') || ''
  const page = Number(searchParams.get('page') || 1)
  const [state, setState] = useState({ loading: true, data: [], meta: null, error: null })

  const setFilter = (key, value) => {
    const next = new URLSearchParams(searchParams)
    if (value) next.set(key, value)
    else next.delete(key)
    if (key !== 'page') next.set('page', '1')
    setSearchParams(next)
  }

  const load = async () => {
    setState((current) => ({ ...current, loading: true, error: null }))
    try {
      const result = await getBlogs({ search: debouncedSearch, category, tag, page, limit: 10 })
      setState({ loading: false, data: result.data || [], meta: result.meta, error: null })
    } catch (error) {
      setState({ loading: false, data: [], meta: null, error: normaliseError(error) })
    }
  }

  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { load() }, [debouncedSearch, category, tag, page])
  useEffect(() => {
    setSearchParams((current) => {
      const next = new URLSearchParams(current)
      if (debouncedSearch) next.set('search', debouncedSearch)
      else next.delete('search')
      return next
    }, { replace: true })
  }, [debouncedSearch, setSearchParams])

  return (
    <main className="page-shell">
      <h1 className="page-title">{t('nav.blog')}</h1>
      <div className="mt-6 grid gap-3 md:grid-cols-[1fr_180px_180px]">
        <Input label="Search" value={search} onChange={(event) => setSearch(event.target.value)} />
        <Select label={t('admin.category')} value={category} onChange={(event) => setFilter('category', event.target.value)}><option value="">All</option><option value="Engineering">Engineering</option><option value="Career">Career</option></Select>
        <Select label="Tag" value={tag} onChange={(event) => setFilter('tag', event.target.value)}><option value="">All</option><option value="React">React</option><option value="AI">AI</option></Select>
      </div>
      {state.loading ? <div className="mt-6 grid gap-4 md:grid-cols-2 lg:grid-cols-3">{[1, 2, 3].map((key) => <Skeleton key={key} className="h-72" />)}</div> : null}
      {state.error ? <div className="mt-6"><ErrorState message={state.error.message} onRetry={load} /></div> : null}
      {!state.loading && !state.error && state.data.length === 0 ? <div className="mt-6"><EmptyState /></div> : null}
      <div className="mt-6 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {state.data.map((blog) => (
          <Link key={blog.id} to={`/blog/${blog.slug}`}>
            <Card className="h-full">
              {blog.coverImage?.url ? <img src={blog.coverImage.url} alt="" width="800" height="440" loading="lazy" decoding="async" className="h-44 w-full rounded-xl object-cover" /> : <div className="h-44 rounded-xl bg-gradient-to-br from-indigo-500/20 to-sky-400/10" />}
              <div className="mt-4 flex flex-wrap items-center gap-2"><Badge tone="neutral">{blog.category}</Badge><span className="text-xs text-muted">{blog.readingTime ? `${blog.readingTime} min` : ''}</span></div>
              <h2 className="mt-3 text-xl font-bold">{blog.title}</h2>
              <p className="mt-2 text-sm text-muted">{blog.excerpt}</p>
              {blog.publishedAt ? <p className="mt-4 text-xs text-muted">{new Date(blog.publishedAt).toLocaleDateString()}</p> : null}
            </Card>
          </Link>
        ))}
      </div>
      {state.meta ? <div className="mt-8"><Pagination page={state.meta.page} totalPages={state.meta.totalPages} onPageChange={(nextPage) => setFilter('page', String(nextPage))} /></div> : null}
    </main>
  )
}

export function BlogDetailPage() {
  const { slug } = useParams()
  const [state, setState] = useState({ loading: true, data: null, error: null })
  const load = async () => {
    setState({ loading: true, data: null, error: null })
    try {
      const result = await getBlog(slug)
      setState({ loading: false, data: result.data, error: null })
      trackEvent('blog_view', slug)
    } catch (error) {
      setState({ loading: false, data: null, error: normaliseError(error) })
    }
  }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { load() }, [slug])
  const title = state.data?.title || t('nav.blog')
  const description = state.data?.excerpt || ''
  useDocumentTitle(title)
  if (state.loading) return <main className="page-shell"><Skeleton className="h-96" /></main>
  if (state.error) return <main className="page-shell"><ErrorState message={state.error.message} onRetry={load} /></main>
  if (!state.data) return null
  return (
    <main className="page-shell">
      <Helmet><title>{title}</title><meta name="description" content={description} /></Helmet>
      <article>
        {state.data.coverImage?.url ? <img src={state.data.coverImage.url} alt="" width="1200" height="720" loading="lazy" decoding="async" className="h-72 w-full rounded-2xl object-cover" /> : null}
        <h1 className="mt-6 page-title">{title}</h1>
        <p className="mt-3 text-sm text-muted">{state.data.category}{state.data.readingTime ? ` · ${state.data.readingTime} min` : ''}{state.data.publishedAt ? ` · ${new Date(state.data.publishedAt).toLocaleDateString()}` : ''}</p>
        <Card className="mt-6"><ReactMarkdown skipHtml>{l(state.data.content)}</ReactMarkdown></Card>
        {state.data.tags?.length ? <div className="mt-5 flex flex-wrap gap-2">{state.data.tags.map((tag) => <Badge key={tag} tone="neutral">{tag}</Badge>)}</div> : null}
        {state.data.related?.length ? (
          <section className="mt-10"><h2 className="text-2xl font-bold">Related articles</h2><div className="mt-4 grid gap-4 md:grid-cols-2">{state.data.related.map((blog) => <Link key={blog.id || blog.slug} to={`/blog/${blog.slug}`}><Card><h3 className="font-bold">{blog.title}</h3><p className="mt-2 text-sm text-muted">{blog.excerpt}</p></Card></Link>)}</div></section>
        ) : null}
      </article>
    </main>
  )
}
