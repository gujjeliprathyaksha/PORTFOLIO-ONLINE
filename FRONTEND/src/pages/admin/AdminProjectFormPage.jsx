import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import toast from 'react-hot-toast'
import ReactMarkdown from 'react-markdown'
import { getAdminProject, updateProject } from '../../services/projects.js'
import { normaliseError } from '../../services/http.js'
import { Button, Card, Input, Select, Tabs, Skeleton, ErrorState } from '../../components/ui/UI.jsx'
import LTextField from '../../components/admin/LTextField.jsx'
import ImageUploader from '../../components/uploads/ImageUploader.jsx'
import { useUnsavedChanges } from '../../hooks/useUnsavedChanges.js'
import { t } from '../../i18n'
import AiDraftPanel from '../../components/ai/AiDraftPanel.jsx'
import HistoryButton from '../../components/admin/HistoryButton.jsx'

export default function AdminProjectFormPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [tab, setTab] = useState('basic')
  const [form, setForm] = useState(null)
  const [baseline, setBaseline] = useState('')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState(null)
  const [draftOpen, setDraftOpen] = useState(false)
  const dirty = Boolean(form && JSON.stringify(form) !== baseline)
  useUnsavedChanges(dirty)

  useEffect(() => {
    let active = true
    getAdminProject(id).then((result) => {
      if (!active) return
      setForm({
        title: { en: '' }, shortDescription: { en: '' }, description: { en: '' },
        architecture: { en: '' }, caseStudy: { en: '' }, techStack: [], features: [],
        challenges: [], screenshots: [], ...result.data,
      })
      setBaseline(JSON.stringify({ title: { en: '' }, shortDescription: { en: '' }, description: { en: '' }, architecture: { en: '' }, caseStudy: { en: '' }, techStack: [], features: [], challenges: [], screenshots: [], ...result.data }))
    }).catch((requestError) => { if (active) setError(normaliseError(requestError)) }).finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [id])

  const setField = (key, value) => setForm((current) => ({ ...current, [key]: value }))
  const save = async (event) => {
    event.preventDefault()
    setSaving(true)
    try {
      const result = await updateProject(id, form)
      setForm(result.data)
      setBaseline(JSON.stringify(result.data))
      toast.success(t('common.save'))
    } catch (requestError) {
      toast.error(normaliseError(requestError).message)
    } finally {
      setSaving(false)
    }
  }

  if (loading) return <Skeleton className="h-96" />
  if (error) return <ErrorState message={error.message} onRetry={() => navigate(0)} />
  if (!form) return null

  return (
    <main>
      <div className="flex flex-wrap items-center justify-between gap-3"><h1 className="page-title">{typeof form.title === 'object' ? form.title.en : form.title}</h1><div className="flex gap-2"><HistoryButton model="Project" docId={form.id} /><Button variant="secondary" onClick={() => navigate('/admin/projects')}>{t('common.previous')}</Button></div></div>
      {dirty ? <p className="mt-3 text-sm text-amber-500">{t('admin.unsaved')}</p> : null}
      <div className="mt-4"><Button type="button" variant="secondary" onClick={() => setDraftOpen(true)}>Draft with AI</Button></div>
      <div className="mt-6"><Tabs items={[{ value: 'basic', label: 'Basic' }, { value: 'content', label: 'Content' }, { value: 'media', label: 'Media' }, { value: 'links', label: 'Links' }]} active={tab} onChange={setTab} /></div>
      <form onSubmit={save} className="mt-6">
        {tab === 'basic' ? <Card className="grid gap-4 md:grid-cols-2"><LTextField label={t('admin.name')} value={form.title} onChange={(value) => setField('title', value)} multiline={false} /><Input label="Slug" value={form.slug || ''} readOnly /><Input label={t('admin.category')} value={form.category || ''} onChange={(event) => setField('category', event.target.value)} /><Select label={t('admin.status')} value={form.status || 'draft'} onChange={(event) => setField('status', event.target.value)}><option value="draft">draft</option><option value="published">published</option></Select><Input label="Start date" type="date" value={form.startDate || ''} onChange={(event) => setField('startDate', event.target.value)} /><Input label="End date" type="date" value={form.endDate || ''} onChange={(event) => setField('endDate', event.target.value)} /><label className="flex items-center gap-2"><input type="checkbox" checked={Boolean(form.isFeatured)} onChange={(event) => setField('isFeatured', event.target.checked)} />{t('project.featured')}</label></Card> : null}
        {tab === 'content' ? <Card className="grid gap-4"><LTextField label="Short description" value={form.shortDescription} onChange={(value) => setField('shortDescription', value)} /><LTextField label="Description" value={form.description} onChange={(value) => setField('description', value)} /><Input label="Features" value={(form.features || []).join('\n')} onChange={(event) => setField('features', event.target.value.split('\n').filter(Boolean))} /><LTextField label="Architecture" value={form.architecture} onChange={(value) => setField('architecture', value)} /><LTextField label="Case study" value={form.caseStudy} onChange={(value) => setField('caseStudy', value)} /><article className="prose max-w-none rounded-xl border border-border p-4 dark:prose-invert"><ReactMarkdown>{typeof form.caseStudy === 'object' ? form.caseStudy.en || '' : form.caseStudy || ''}</ReactMarkdown></article></Card> : null}
        {tab === 'media' ? <Card className="grid gap-6"><div><p className="mb-2 font-semibold">Screenshots</p><ImageUploader value={form.screenshots} onChange={(assets) => setField('screenshots', assets)} folder="projects/screenshots" multiple maxFiles={8} /></div><div><p className="mb-2 font-semibold">Architecture image</p><ImageUploader value={form.architectureImage} onChange={(asset) => setField('architectureImage', asset)} folder="projects/architecture" /></div></Card> : null}
        {tab === 'links' ? <Card className="grid gap-4 md:grid-cols-2"><Input label="GitHub URL" type="url" value={form.githubUrl || ''} onChange={(event) => setField('githubUrl', event.target.value)} /><Input label="Live URL" type="url" value={form.liveUrl || ''} onChange={(event) => setField('liveUrl', event.target.value)} /></Card> : null}
        <div className="mt-5"><Button type="submit" loading={saving}>{t('common.save')}</Button></div>
      </form>
      <AiDraftPanel open={draftOpen} kind="project" onClose={() => setDraftOpen(false)} onUse={(draft) => setField('caseStudy', { ...(typeof form.caseStudy === 'object' ? form.caseStudy : {}), en: draft })} />
    </main>
  )
}
