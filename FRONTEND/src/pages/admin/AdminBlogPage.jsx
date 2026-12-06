import { useEffect, useMemo, useState } from 'react'
import toast from 'react-hot-toast'
import ReactMarkdown from 'react-markdown'
import { createBlog, deleteBlog, getAdminBlogs, setBlogStatus, updateBlog } from '../../services/blogs.js'
import { normaliseError } from '../../services/http.js'
import { Badge, Button, Card, ConfirmDialog, EmptyState, ErrorState, Input, Modal, Select, Skeleton } from '../../components/ui/UI.jsx'
import LTextField from '../../components/admin/LTextField.jsx'
import ImageUploader from '../../components/uploads/ImageUploader.jsx'
import DataTable from '../../components/admin/DataTable.jsx'
import { useResource } from '../../hooks/useResource.js'
import { t } from '../../i18n'
import AiDraftPanel from '../../components/ai/AiDraftPanel.jsx'
import HistoryButton from '../../components/admin/HistoryButton.jsx'

export default function AdminBlogPage() {
  const resource = useResource()
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState('')
  const [modal, setModal] = useState(false)
  const [editing, setEditing] = useState(null)
  const [pendingDelete, setPendingDelete] = useState(null)
  const [form, setForm] = useState({})
  const [formError, setFormError] = useState('')
  const [draftOpen, setDraftOpen] = useState(false)

  const load = async () => {
    try { await resource.run(() => getAdminBlogs({ search, status })) } catch (error) { toast.error(error.message) }
  }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { load() }, [status])

  const setField = (key, value) => setForm((current) => ({ ...current, [key]: value }))
  const openCreate = () => {
    setEditing(null)
    setForm({ title: { en: '' }, excerpt: '', content: { en: '' }, category: 'Engineering', tags: [], coverImage: null, status: 'draft' })
    setFormError('')
    setModal(true)
  }
  const openEdit = (row) => { setEditing(row); setForm({ ...row, tags: row.tags || [] }); setFormError(''); setModal(true) }

  const save = async (nextStatus = form.status || 'draft') => {
    if (!form.title?.en?.trim()) { setFormError('Title is required'); return }
    try {
      const payload = { ...form, status: nextStatus }
      if (editing) await updateBlog(editing.id, payload)
      else await createBlog(payload)
      toast.success(t('common.save'))
      setModal(false)
      await load()
    } catch (error) {
      toast.error(normaliseError(error).message)
    }
  }

  const remove = async () => {
    try { await deleteBlog(pendingDelete.id); toast.success(t('common.delete')); setPendingDelete(null); await load() } catch (error) { toast.error(normaliseError(error).message) }
  }
  const changeStatus = async (row) => {
    const next = row.status === 'published' ? 'draft' : 'published'
    try { await setBlogStatus(row.id, next); toast.success(t('common.save')); await load() } catch (error) { toast.error(normaliseError(error).message) }
  }

  const rows = useMemo(() => resource.items.filter((item) =>
    (!search || `${typeof item.title === 'object' ? item.title.en : item.title} ${item.category || ''}`.toLowerCase().includes(search.toLowerCase())) &&
    (!status || item.status === status),
  ), [resource.items, search, status])

  const columns = [
    { key: 'title', header: t('admin.name'), render: (row) => typeof row.title === 'object' ? row.title.en : row.title },
    { key: 'category', header: t('admin.category'), render: (row) => <Badge tone="neutral">{row.category || '-'}</Badge> },
    { key: 'status', header: t('admin.status') },
    { key: 'readingTime', header: 'Reading time', render: (row) => `${row.readingTime || 0} min` },
    { key: 'actions', header: '', render: (row) => <div className="flex gap-1"><Button variant="secondary" onClick={() => openEdit(row)}>{t('common.edit')}</Button><Button variant={row.status === 'published' ? 'ghost' : 'secondary'} onClick={() => changeStatus(row)}>{row.status === 'published' ? 'Unpublish' : 'Publish'}</Button><Button variant="danger" onClick={() => setPendingDelete(row)}>{t('common.delete')}</Button></div> },
  ]

  return (
    <main>
      <div className="flex items-end justify-between gap-4"><h1 className="page-title">{t('nav.blog')}</h1><Button onClick={openCreate}>{t('common.create')}</Button></div>
      <div className="mt-4"><Button variant="secondary" onClick={() => { openCreate(); setDraftOpen(true) }}>Draft with AI</Button></div>
      <Card className="mt-6 grid gap-3 md:grid-cols-[1fr_220px]"><Input label={t('common.search')} value={search} onChange={(event) => setSearch(event.target.value)} /><Select label={t('admin.status')} value={status} onChange={(event) => setStatus(event.target.value)}><option value="">All</option><option value="draft">Draft</option><option value="published">Published</option></Select></Card>
      {resource.loading ? <div className="mt-6"><Skeleton className="h-64" /></div> : null}
      {resource.error ? <div className="mt-6"><ErrorState message={resource.error.message} onRetry={load} /></div> : null}
      {!resource.loading && !resource.error && rows.length === 0 ? <div className="mt-6"><EmptyState /></div> : null}
      {!resource.loading && rows.length > 0 ? <Card className="mt-6"><DataTable columns={columns} rows={rows} /></Card> : null}
      <Modal open={modal} title={editing ? t('common.edit') : t('common.create')} onClose={() => setModal(false)}>
        <div className="grid max-h-[75vh] gap-4 overflow-y-auto">
          {editing ? <HistoryButton model="Blog" docId={editing.id} /> : null}
          <LTextField label="Title" value={form.title} onChange={(value) => setField('title', value)} multiline={false} />
          <Input label="Excerpt" value={form.excerpt || ''} onChange={(event) => setField('excerpt', event.target.value)} />
          <LTextField label="Markdown content" value={form.content} onChange={(value) => setField('content', value)} />
          {form.content ? <Card><p className="mb-3 text-xs font-semibold text-muted">Live preview</p><article className="prose max-w-none dark:prose-invert"><ReactMarkdown skipHtml>{typeof form.content === 'object' ? form.content.en || '' : form.content}</ReactMarkdown></article></Card> : null}
          <div><p className="mb-2 text-sm font-medium">Cover image</p><ImageUploader value={form.coverImage} onChange={(asset) => setField('coverImage', asset)} folder="blogs" /></div>
          <Input label={t('admin.category')} value={form.category || ''} onChange={(event) => setField('category', event.target.value)} />
          <Input label="Tags" value={(form.tags || []).join(', ')} onChange={(event) => setField('tags', event.target.value.split(',').map((item) => item.trim()).filter(Boolean))} />
          {formError ? <p role="alert" className="text-sm text-red-500">{formError}</p> : null}
          <div className="flex justify-end gap-2"><Button variant="secondary" onClick={() => setModal(false)}>{t('common.cancel')}</Button><Button variant="secondary" onClick={() => save('draft')}>Save draft</Button><Button onClick={() => save('published')}>Publish</Button></div>
        </div>
      </Modal>
      <ConfirmDialog open={Boolean(pendingDelete)} title={t('common.delete')} message={typeof pendingDelete?.title === 'object' ? pendingDelete.title.en : pendingDelete?.title || ''} onClose={() => setPendingDelete(null)} onConfirm={remove} />
      <AiDraftPanel open={draftOpen} kind="blog" onClose={() => setDraftOpen(false)} onUse={(draft) => setField('content', { ...(typeof form.content === 'object' ? form.content : {}), en: draft })} />
    </main>
  )
}
