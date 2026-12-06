import { useEffect, useState } from 'react'
import toast from 'react-hot-toast'
import { activateResume, createResume, deleteResume, getAdminResumes } from '../../services/resumes.js'
import { normaliseError } from '../../services/http.js'
import { Badge, Button, Card, ConfirmDialog, EmptyState, ErrorState, Input, Skeleton } from '../../components/ui/UI.jsx'
import ImageUploader from '../../components/uploads/ImageUploader.jsx'
import { t } from '../../i18n'
import AiDraftPanel from '../../components/ai/AiDraftPanel.jsx'

export default function AdminResumePage() {
  const [state, setState] = useState({ loading: true, data: [], error: null })
  const [file, setFile] = useState(null)
  const [title, setTitle] = useState('')
  const [version, setVersion] = useState('')
  const [saving, setSaving] = useState(false)
  const [pendingDelete, setPendingDelete] = useState(null)
  const [draftOpen, setDraftOpen] = useState(false)

  const load = async () => {
    setState((current) => ({ ...current, loading: true, error: null }))
    try {
      const result = await getAdminResumes()
      setState({ loading: false, data: result.data || [], error: null })
    } catch (error) {
      setState({ loading: false, data: [], error: normaliseError(error) })
    }
  }
  useEffect(() => { load() }, [])

  const create = async () => {
    if (!file?.url || !title.trim()) {
      toast.error('Title and PDF are required')
      return
    }
    setSaving(true)
    try {
      await createResume({ title: title.trim(), versionLabel: version.trim(), file })
      toast.success(t('common.save'))
      setTitle('')
      setVersion('')
      setFile(null)
      await load()
    } catch (error) {
      toast.error(normaliseError(error).message)
    } finally {
      setSaving(false)
    }
  }

  const activate = async (resume) => {
    try {
      await activateResume(resume.id)
      toast.success('Resume activated')
      await load()
    } catch (error) {
      toast.error(normaliseError(error).message)
    }
  }

  const remove = async () => {
    if (pendingDelete.isActive) {
      toast.error('The active resume cannot be deleted')
      setPendingDelete(null)
      return
    }
    try {
      await deleteResume(pendingDelete.id)
      toast.success(t('common.delete'))
      setPendingDelete(null)
      await load()
    } catch (error) {
      const normalized = normaliseError(error)
      toast.error(normalized.message)
      setPendingDelete(null)
    }
  }

  return (
    <main>
      <h1 className="page-title">Resume</h1>
      <div className="mt-4"><Button variant="secondary" onClick={() => setDraftOpen(true)}>Draft with AI</Button></div>
      <Card className="mt-6 grid gap-4 md:grid-cols-2">
        <div><p className="mb-2 text-sm font-medium">PDF</p><ImageUploader value={file} onChange={setFile} folder="resumes" accept="pdf" /></div>
        <div className="space-y-4"><Input label="Title" value={title} onChange={(event) => setTitle(event.target.value)} /><Input label="Version label" value={version} onChange={(event) => setVersion(event.target.value)} /><Button loading={saving} onClick={create}>Upload resume</Button></div>
      </Card>
      {state.loading ? <div className="mt-6"><Skeleton className="h-64" /></div> : null}
      {state.error ? <div className="mt-6"><ErrorState message={state.error.message} onRetry={load} /></div> : null}
      {!state.loading && !state.error && state.data.length === 0 ? <div className="mt-6"><EmptyState /></div> : null}
      {state.data.length > 0 ? (
        <div className="mt-6 grid gap-4">
          {state.data.map((resume) => (
            <Card key={resume.id} className="flex flex-wrap items-center justify-between gap-4">
              <div><div className="flex items-center gap-2"><h2 className="font-semibold">{resume.title}</h2>{resume.isActive ? <Badge tone="success">Active</Badge> : null}</div><p className="mt-1 text-sm text-muted">{resume.versionLabel || resume.version || ''}</p></div>
              <div className="flex gap-2"><Button variant="secondary" disabled={resume.isActive} onClick={() => activate(resume)}>Activate</Button><Button variant="danger" disabled={resume.isActive} onClick={() => setPendingDelete(resume)}>Delete</Button></div>
            </Card>
          ))}
        </div>
      ) : null}
      <ConfirmDialog open={Boolean(pendingDelete)} title={t('common.delete')} message={`Delete ${pendingDelete?.title || ''}?`} onClose={() => setPendingDelete(null)} onConfirm={remove} />
      <AiDraftPanel open={draftOpen} kind="resume" onClose={() => setDraftOpen(false)} onUse={(draft) => setVersion((current) => current || draft.slice(0, 80))} />
    </main>
  )
}
