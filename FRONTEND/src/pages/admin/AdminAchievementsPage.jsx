import { useEffect, useMemo, useState } from 'react'
import toast from 'react-hot-toast'
import { createAchievement, deleteAchievement, getAdminAchievements, reorderAchievements, setAchievementVisibility, updateAchievement } from '../../services/achievements.js'
import { normaliseError } from '../../services/http.js'
import { Badge, Button, Card, ConfirmDialog, EmptyState, ErrorState, Input, Modal, Select, Skeleton } from '../../components/ui/UI.jsx'
import DataTable from '../../components/admin/DataTable.jsx'
import LTextField from '../../components/admin/LTextField.jsx'
import ImageUploader from '../../components/uploads/ImageUploader.jsx'
import { useResource } from '../../hooks/useResource.js'
import { t } from '../../i18n'
import AiDraftPanel from '../../components/ai/AiDraftPanel.jsx'
import HistoryButton from '../../components/admin/HistoryButton.jsx'

export default function AdminAchievementsPage() {
  const resource = useResource()
  const [search, setSearch] = useState('')
  const [type, setType] = useState('')
  const [modal, setModal] = useState(false)
  const [editing, setEditing] = useState(null)
  const [pendingDelete, setPendingDelete] = useState(null)
  const [form, setForm] = useState({})
  const [formError, setFormError] = useState('')
  const [draftOpen, setDraftOpen] = useState(false)

  const load = async () => {
    try { await resource.run(() => getAdminAchievements()) } catch (error) { toast.error(error.message) }
  }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { load() }, [])
  const setField = (key, value) => setForm((current) => ({ ...current, [key]: value }))
  const openCreate = () => { setEditing(null); setForm({ title: { en: '' }, description: { en: '' }, type: 'award', date: '', organization: '', image: null, isVisible: true }); setFormError(''); setModal(true) }
  const openEdit = (row) => { setEditing(row); setForm({ ...row }); setFormError(''); setModal(true) }

  const save = async () => {
    if (!form.title?.en?.trim() || !form.type || !form.date) { setFormError(t('common.error')); return }
    try {
      if (editing) await updateAchievement(editing.id, form)
      else await createAchievement(form)
      toast.success(t('common.save'))
      setModal(false)
      await load()
    } catch (error) { toast.error(normaliseError(error).message) }
  }
  const toggle = async (row) => {
    try { await setAchievementVisibility(row.id, !row.isVisible); toast.success(t('common.save')); await load() } catch (error) { toast.error(normaliseError(error).message) }
  }
  const move = async (row, direction) => {
    const index = resource.items.findIndex((item) => item.id === row.id)
    const target = resource.items[index + direction]
    if (!target) return
    const items = resource.items.map((item) => item.id === row.id ? { id: item.id, order: target.order } : item.id === target.id ? { id: item.id, order: row.order } : { id: item.id, order: item.order })
    try { await reorderAchievements(items); await load(); toast.success(t('common.save')) } catch (error) { toast.error(normaliseError(error).message) }
  }
  const remove = async () => {
    try { await deleteAchievement(pendingDelete.id); toast.success(t('common.delete')); setPendingDelete(null); await load() } catch (error) { toast.error(normaliseError(error).message) }
  }
  const rows = useMemo(() => resource.items.filter((item) => (!type || item.type === type) && (!search || `${typeof item.title === 'object' ? item.title.en : item.title} ${item.organization || ''}`.toLowerCase().includes(search.toLowerCase()))).sort((a, b) => new Date(b.date || 0) - new Date(a.date || 0)), [resource.items, type, search])
  const columns = [
    { key: 'title', header: t('admin.name'), render: (row) => typeof row.title === 'object' ? row.title.en : row.title },
    { key: 'type', header: 'Type', render: (row) => <Badge tone="neutral">{row.type}</Badge> },
    { key: 'organization', header: 'Organization' },
    { key: 'date', header: 'Date' },
    { key: 'visible', header: t('common.visible'), render: (row) => <button type="button" role="switch" aria-checked={row.isVisible} onClick={() => toggle(row)} className={`h-6 w-11 rounded-full p-1 ${row.isVisible ? 'bg-accent' : 'bg-border'}`}><span className={`block h-4 w-4 rounded-full bg-white ${row.isVisible ? 'translate-x-5' : ''}`} /></button> },
    { key: 'actions', header: '', render: (row) => <div className="flex gap-1"><Button variant="ghost" onClick={() => move(row, -1)}>{t('common.moveUp')}</Button><Button variant="ghost" onClick={() => move(row, 1)}>{t('common.moveDown')}</Button><Button variant="secondary" onClick={() => openEdit(row)}>{t('common.edit')}</Button><Button variant="danger" onClick={() => setPendingDelete(row)}>{t('common.delete')}</Button></div> },
  ]
  return (
    <main>
      <div className="flex items-end justify-between gap-4"><h1 className="page-title">{t('nav.achievements')}</h1><Button onClick={openCreate}>{t('common.create')}</Button></div>
      <div className="mt-4"><Button variant="secondary" onClick={() => { openCreate(); setDraftOpen(true) }}>Draft with AI</Button></div>
      <Card className="mt-6 grid gap-3 md:grid-cols-[1fr_220px]"><Input label={t('common.search')} value={search} onChange={(event) => setSearch(event.target.value)} /><Select label="Type" value={type} onChange={(event) => setType(event.target.value)}><option value="">All</option>{['hackathon', 'training', 'award', 'competition', 'milestone'].map((item) => <option key={item} value={item}>{item}</option>)}</Select></Card>
      {resource.loading ? <div className="mt-6"><Skeleton className="h-64" /></div> : null}
      {resource.error ? <div className="mt-6"><ErrorState message={resource.error.message} onRetry={load} /></div> : null}
      {!resource.loading && !resource.error && rows.length === 0 ? <div className="mt-6"><EmptyState /></div> : null}
      {!resource.loading && rows.length > 0 ? <Card className="mt-6"><DataTable columns={columns} rows={rows} /></Card> : null}
      <Modal open={modal} title={editing ? t('common.edit') : t('common.create')} onClose={() => setModal(false)}>
        <div className="grid max-h-[70vh] gap-4 overflow-y-auto">
          {editing ? <HistoryButton model="Achievement" docId={editing.id} /> : null}
          <LTextField label="Title" value={form.title} onChange={(value) => setField('title', value)} multiline={false} />
          <LTextField label="Description" value={form.description} onChange={(value) => setField('description', value)} />
          <Select label="Type" value={form.type || 'award'} onChange={(event) => setField('type', event.target.value)}>{['hackathon', 'training', 'award', 'competition', 'milestone'].map((item) => <option key={item} value={item}>{item}</option>)}</Select>
          <Input label="Date" type="date" value={form.date || ''} onChange={(event) => setField('date', event.target.value)} />
          <Input label="Organization" value={form.organization || ''} onChange={(event) => setField('organization', event.target.value)} />
          <div><p className="mb-2 text-sm font-medium">Image</p><ImageUploader value={form.image} onChange={(asset) => setField('image', asset)} folder="achievements" /></div>
          {formError ? <p role="alert" className="text-sm text-red-500">{formError}</p> : null}
          <div className="flex justify-end gap-2"><Button variant="secondary" onClick={() => setModal(false)}>{t('common.cancel')}</Button><Button onClick={save}>{t('common.save')}</Button></div>
        </div>
      </Modal>
      <ConfirmDialog open={Boolean(pendingDelete)} title={t('common.delete')} message={typeof pendingDelete?.title === 'object' ? pendingDelete.title.en : pendingDelete?.title || ''} onClose={() => setPendingDelete(null)} onConfirm={remove} />
      <AiDraftPanel open={draftOpen} kind="achievement" onClose={() => setDraftOpen(false)} onUse={(draft) => setField('description', { ...(typeof form.description === 'object' ? form.description : {}), en: draft })} />
    </main>
  )
}
