import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import ReactMarkdown from 'react-markdown'
import { ExternalLink, Github, X } from 'lucide-react'
import { getProject } from '../services/projects.js'
import { normaliseError } from '../services/http.js'
import { Badge, Button, Card, ErrorState, Skeleton } from '../components/ui/UI.jsx'
import { useDocumentTitle } from '../hooks/useDocumentTitle.js'
import { l, t } from '../i18n'
import { explainProject } from '../services/ai.js'
import { mapAiError } from '../utils/ai.js'
import { trackEvent } from '../services/analytics.js'

export function getNextLightboxIndex(index, delta, length) {
  if (!length) return 0
  return (index + delta + length) % length
}

export default function ProjectDetailPage() {
  const { slug } = useParams()
  const [state, setState] = useState({ loading: true, data: null, error: null })
  const [lightbox, setLightbox] = useState(null)
  const [explanation, setExplanation] = useState({ loading: false, kind: '', text: '', error: '' })

  const load = async () => {
    setState({ loading: true, data: null, error: null })
    try {
      const result = await getProject(slug)
      setState({ loading: false, data: result.data, error: null })
      trackEvent('project_view', slug)
    } catch (error) {
      setState({ loading: false, data: null, error: normaliseError(error) })
    }
  }

  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { load() }, [slug])
  useEffect(() => {
    if (lightbox === null) return
    const handler = (event) => {
      if (event.key === 'Escape') setLightbox(null)
      if (event.key === 'ArrowRight') setLightbox((index) => getNextLightboxIndex(index, 1, state.data?.screenshots?.length || 0))
      if (event.key === 'ArrowLeft') setLightbox((index) => getNextLightboxIndex(index, -1, state.data?.screenshots?.length || 0))
    }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [lightbox, state.data])

  useDocumentTitle(state.data?.title || t('nav.projects'))

  if (state.loading) return <main className="page-shell"><Skeleton className="h-96" /></main>
  if (state.error) {
    if (state.error.status === 404) return (
      <main className="page-shell"><Card className="text-center"><h1 className="page-title">{t('project.notFound')}</h1><Link className="mt-6 inline-flex" to="/projects"><Button>{t('project.back')}</Button></Link></Card></main>
    )
    return <main className="page-shell"><ErrorState message={state.error.message} onRetry={load} /></main>
  }
  if (!state.data) return null

  const project = state.data
  return (
    <main className="page-shell">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div><Badge tone="neutral">{project.status}</Badge><h1 className="mt-4 page-title">{l(project.title)}</h1></div>
        <div className="flex gap-2">{project.githubUrl ? <a href={project.githubUrl} target="_blank" rel="noopener noreferrer" className="inline-flex"><Button variant="secondary"><Github size={17} />{t('project.github')}</Button></a> : null}{project.liveUrl ? <a href={project.liveUrl} target="_blank" rel="noopener noreferrer" className="inline-flex"><Button><ExternalLink size={17} />{t('project.live')}</Button></a> : null}</div>
      </div>
      {project.screenshots?.length ? (
        <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {project.screenshots.map((asset, index) => <button key={asset.publicId || asset.url || index} type="button" onClick={() => setLightbox(index)} className="overflow-hidden rounded-2xl border border-border"><img src={asset.url} alt="" width="800" height="520" loading="lazy" decoding="async" className="h-52 w-full object-cover transition hover:scale-[1.02]" /></button>)}
        </div>
      ) : null}
      <div className="mt-8 grid gap-5 lg:grid-cols-[1fr_300px]">
        <Card><h2 className="text-xl font-bold">{t('portfolio.about')}</h2><p className="mt-4 leading-7 text-muted">{l(project.description)}</p>{project.features?.length ? <><h3 className="mt-6 font-semibold">Features</h3><ul className="mt-3 list-disc space-y-2 pl-5">{project.features.map((feature, index) => <li key={index}>{l(feature)}</li>)}</ul></> : null}</Card>
        <Card><h2 className="font-semibold">{t('admin.category')}</h2><p className="mt-2 text-muted">{project.category}</p><h2 className="mt-5 font-semibold">Tech stack</h2><div className="mt-3 flex flex-wrap gap-2">{(project.techStack || []).map((tech) => <Badge key={tech} tone="neutral">{tech}</Badge>)}</div></Card>
      </div>
      {project.challenges?.length ? <section className="mt-8"><h2 className="page-title text-2xl">Challenges</h2><div className="mt-4 grid gap-4 md:grid-cols-2">{project.challenges.map((item, index) => <Card key={index}><p className="font-semibold text-amber-500">{l(item.challenge)}</p><p className="mt-3 text-muted">{l(item.solution)}</p></Card>)}</div></section> : null}
      {project.architecture || project.architectureImage ? <Card className="mt-8"><h2 className="text-xl font-bold">Architecture</h2>{project.architectureImage?.url ? <img src={project.architectureImage.url} alt="" width="1200" height="420" loading="lazy" decoding="async" className="mt-4 max-h-[420px] w-full rounded-xl object-contain" /> : null}<p className="mt-4 text-muted">{l(project.architecture)}</p></Card> : null}
      {project.caseStudy ? <Card className="mt-8"><h2 className="text-xl font-bold">Case study</h2><article className="prose mt-4 max-w-none dark:prose-invert"><ReactMarkdown>{l(project.caseStudy)}</ReactMarkdown></article></Card> : null}
      <Card className="mt-8">
        <h2 className="text-xl font-bold">AI project explainer</h2>
        <div className="mt-4 flex flex-wrap gap-2">
          {['Objectives', 'Technologies', 'Architecture', 'Features'].map((kind) => (
            <Button
              key={kind}
              variant="secondary"
              loading={explanation.loading && explanation.kind === kind}
              onClick={async () => {
                setExplanation({ loading: true, kind, text: '', error: '' })
                try {
                  const result = await explainProject({ slug: project.slug, aspect: kind.toLowerCase(), language: localStorage.getItem('pf_lang') || 'en' })
                  setExplanation({ loading: false, kind, text: result.data?.answer || result.data?.reply || result.data?.message || '', error: '' })
                } catch (error) {
                  setExplanation({ loading: false, kind, text: '', error: mapAiError(normaliseError(error)) })
                }
              }}
            >
              {kind}
            </Button>
          ))}
        </div>
        {explanation.error ? <p role="alert" className="mt-4 text-sm text-red-500">{explanation.error}</p> : null}
        {explanation.text ? <p className="mt-5 whitespace-pre-wrap leading-7 text-muted">{explanation.text}</p> : null}
      </Card>
      {lightbox !== null ? (
        <div role="dialog" aria-modal="true" aria-label="Project screenshot" className="fixed inset-0 z-50 grid place-items-center bg-slate-950/90 p-4" onMouseDown={(event) => event.target === event.currentTarget && setLightbox(null)}>
          <button type="button" onClick={() => setLightbox(null)} className="absolute right-5 top-5 grid h-11 w-11 place-items-center rounded-full bg-white/10 text-white" aria-label={t('common.close')}><X /></button>
          <img src={project.screenshots[lightbox].url} alt="" width="1200" height="800" className="max-h-[85vh] max-w-[90vw] rounded-xl object-contain" />
        </div>
      ) : null}
    </main>
  )
}
