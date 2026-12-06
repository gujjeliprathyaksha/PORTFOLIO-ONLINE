import { useEffect, useState } from 'react'
import { Download } from 'lucide-react'
import { generateResume, getActiveResume } from '../services/resumes.js'
import { normaliseError } from '../services/http.js'
import { Button, Card, EmptyState, ErrorState, Select, Skeleton } from '../components/ui/UI.jsx'
import { createPdfBlobUrl, revokeBlobUrl } from '../utils/blobUrl.js'
import { useDocumentTitle } from '../hooks/useDocumentTitle.js'
import { trackEvent } from '../services/analytics.js'

export default function ResumePage() {
  useDocumentTitle('Resume')
  const [active, setActive] = useState({ loading: true, data: null, error: null })
  const [template, setTemplate] = useState('modern')
  const [generatedUrl, setGeneratedUrl] = useState('')
  const [generatedLoading, setGeneratedLoading] = useState(false)
  const [generatedError, setGeneratedError] = useState('')

  const loadActive = async () => {
    setActive({ loading: true, data: null, error: null })
    try {
      const result = await getActiveResume()
      setActive({ loading: false, data: result.data, error: null })
    } catch (error) {
      const normalized = normaliseError(error)
      setActive({ loading: false, data: null, error: normalized.status === 404 ? { notFound: true } : normalized })
    }
  }

  useEffect(() => { loadActive() }, [])
  useEffect(() => () => revokeBlobUrl(generatedUrl), [generatedUrl])

  const generate = async () => {
    setGeneratedLoading(true)
    setGeneratedError('')
    try {
      const blob = await generateResume(template)
      const nextUrl = createPdfBlobUrl(blob)
      revokeBlobUrl(generatedUrl)
      setGeneratedUrl(nextUrl)
    } catch (error) {
      setGeneratedError(normaliseError(error).message)
    } finally {
      setGeneratedLoading(false)
    }
  }

  return (
    <main className="page-shell">
      <h1 className="page-title">Resume</h1>
      <div className="mt-6 grid gap-5 lg:grid-cols-2">
        <Card>
          <h2 className="text-xl font-bold">Uploaded resume</h2>
          {active.loading ? <div className="mt-5"><Skeleton className="h-72" /></div> : null}
          {active.error?.notFound ? <div className="mt-5"><EmptyState title="No resume uploaded yet" /></div> : null}
          {active.error && !active.error.notFound ? <div className="mt-5"><ErrorState message={active.error.message} onRetry={loadActive} /></div> : null}
          {active.data ? (
            <div className="mt-5">
              <iframe title="Uploaded resume preview" src={active.data.url} className="h-[420px] w-full rounded-xl border border-border" />
              <a href={active.data.url} target="_blank" rel="noopener noreferrer" download className="mt-4 inline-flex" onClick={() => trackEvent('resume_download', 'uploaded')}>
                <Button><Download size={17} />Download resume</Button>
              </a>
              <p className="mt-3 text-sm text-muted">If the preview is unavailable, use the download link.</p>
            </div>
          ) : null}
        </Card>
        <Card>
          <h2 className="text-xl font-bold">Generated resume</h2>
          <p className="mt-2 text-sm text-muted">The generated resume is English only.</p>
          <div className="mt-5">
            <Select label="Template" value={template} onChange={(event) => setTemplate(event.target.value)}><option value="modern">Modern</option><option value="classic">Classic</option><option value="minimal">Minimal</option></Select>
            <Button className="mt-4" loading={generatedLoading} onClick={generate}>Generate preview</Button>
          </div>
          {generatedError ? <div className="mt-4"><ErrorState message={generatedError} onRetry={generate} /></div> : null}
          {generatedUrl ? (
            <div className="mt-5">
              <iframe title="Generated resume preview" src={generatedUrl} className="h-[420px] w-full rounded-xl border border-border" />
              <a href={generatedUrl} download="generated-resume.pdf" className="mt-4 inline-flex" onClick={() => trackEvent('resume_download', 'generated')}><Button variant="secondary"><Download size={17} />Download generated resume</Button></a>
            </div>
          ) : null}
        </Card>
      </div>
    </main>
  )
}
