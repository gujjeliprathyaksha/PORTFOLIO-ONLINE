import { useEffect, useMemo, useState } from 'react'
import toast from 'react-hot-toast'
import { createExperience, deleteExperience, getAdminExperience, reorderExperience, setExperienceVisibility, updateExperience } from '../../services/experience.js'
import { normaliseError } from '../../services/http.js'
import { Badge, Button, Card, ConfirmDialog, EmptyState, ErrorState, Input, Modal, Select, Skeleton } from '../../components/ui/UI.jsx'
import DataTable from '../../components/admin/DataTable.jsx'
import LTextField from '../../components/admin/LTextField.jsx'
import { useResource } from '../../hooks/useResource.js'
import { formatExperienceDates, validateExperienceDates } from '../../utils/journey.js'
import { t } from '../../i18n'
import HistoryButton from '../../components/admin/HistoryButton.jsx'

export default function AdminExperiencePage() {
  const resource = useResource()
  const [search, setSearch] = useState('')
  const [type, setType] = useState('')
  const [modal, setModal] = useState(false)
  const [editing, setEditing] = useState(null)
  const [pendingDelete, setPendingDelete] = useState(null)
  const [form, setForm] = useState({})
  const [formError, setFormError] = useState('')

  const load = async () => {
    try { await resource.run(() => getAdminExperience()) } catch (error) { toast.error(error.message) }
  }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { load() }, [])

  const setField = (key, value) => setForm((current) => ({ ...current, [key]: value }))
  const openCreate = () => {
    setEditing(null)
    setForm({ type: 'work', organization: '', role: { en: '' }, location: '', startDate: '', endDate: '', isCurrent: false, responsibilities: [], technologies: [], isVisible: true })
    setFormError('')
    setModal(true)
  }
  const openEdit = (row) => { setEditing(row); setForm({ ...row, responsibilities: row.responsibilities || [], technologies: row.technologies || [] }); setFormError(''); setModal(true) }

  const save = async () => {
    if (!form.organization?.trim()) { setFormError('Organization is required'); return }
    if (!form.role?.en?.trim()) { setFormError('Role is required'); return }
    const validation = validateExperienceDates(form.startDate, form.endDate, form.isCurrent)
    if (validation) { setFormError(validation); return }
    try {
      const payload = form.isCurrent ? { ...form, endDate: null } : form
      if (editing) await updateExperience(editing.id, payload)
      else await createExperience(payload)
      toast.success(t('common.save'))
      setModal(false)
      await load()
    } catch (error) {
      toast.error(normaliseError(error).message)
    }
  }

  const toggle = async (row) => {
    try { await setExperienceVisibility(row.id, !row.isVisible); toast.success(t('common.save')); await load() } catch (error) { toast.error(normaliseError(error).message) }
  }
  const move = async (row, direction) => {
    const index = resource.items.findIndex((item) => item.id === row.id)
    const target = resource.items[index + direction]
    if (!target) return
    const items = resource.items.map((item) => item.id === row.id ? { id: item.id, order: target.order } : item.id === target.id ? { id: item.id, order: row.order } : { id: item.id, order: item.order })
    try { await reorderExperience(items); await load(); toast.success(t('common.save')) } catch (error) { toast.error(normaliseError(error).message) }
  }
  const remove = async () => {
    try { await deleteExperience(pendingDelete.id); toast.success(t('common.delete')); setPendingDelete(null); await load() } catch (error) { toast.error(normaliseError(error).message) }
  }

  const rows = useMemo(() => resource.items.filter((item) =>
    (!type || item.type === type) &&
    (!search || `${item.organization} ${typeof item.role === 'object' ? item.role.en : item.role}`.toLowerCase().includes(search.toLowerCase())),
  ), [resource.items, type, search])

  const columns = [
    { key: 'organization', header: 'Organization' },
    { key: 'role', header: 'Role', render: (row) => typeof row.role === 'object' ? row.role.en : row.role },
    { key: 'type', header: 'Type', render: (row) => <Badge tone="neutral">{row.type}</Badge> },
    { key: 'dates', header: 'Dates', render: (row) => formatExperienceDates(row.startDate, row.endDate, row.isCurrent) },
    { key: 'visible', header: t('common.visible'), render: (row) => <button type="button" role="switch" aria-checked={row.isVisible} onClick={() => toggle(row)} className={`h-6 w-11 rounded-full p-1 ${row.isVisible ? 'bg-accent' : 'bg-border'}`}><span className={`block h-4 w-4 rounded-full bg-white ${row.isVisible ? 'translate-x-5' : ''}`} /></button> },
    { key: 'actions', header: '', render: (row) => <div className="flex gap-1"><Button variant="ghost" onClick={() => move(row, -1)}>{t('common.moveUp')}</Button><Button variant="ghost" onClick={() => move(row, 1)}>{t('common.moveDown')}</Button><Button variant="secondary" onClick={() => openEdit(row)}>{t('common.edit')}</Button><Button variant="danger" onClick={() => setPendingDelete(row)}>{t('common.delete')}</Button></div> },
  ]

  return (
    <main>
      <div className="flex items-end justify-between gap-4"><h1 className="page-title">{t('nav.experience')}</h1><Button onClick={openCreate}>{t('common.create')}</Button></div>
      <Card className="mt-6 grid gap-3 md:grid-cols-[1fr_220px]"><Input label={t('common.search')} value={search} onChange={(event) => setSearch(event.target.value)} /><Select label="Type" value={type} onChange={(event) => setType(event.target.value)}><option value="">All</option>{['internship', 'training', 'work', 'freelance'].map((item) => <option key={item} value={item}>{item}</option>)}</Select></Card>
      {resource.loading ? <div className="mt-6"><Skeleton className="h-64" /></div> : null}
      {resource.error ? <div className="mt-6"><ErrorState message={resource.error.message} onRetry={load} /></div> : null}
      {!resource.loading && !resource.error && rows.length === 0 ? <div className="mt-6"><EmptyState /></div> : null}
      {!resource.loading && rows.length > 0 ? <Card className="mt-6"><DataTable columns={columns} rows={rows} /></Card> : null}
      <Modal open={modal} title={editing ? t('common.edit') : t('common.create')} onClose={() => setModal(false)}>
        <div className="grid max-h-[70vh] gap-4 overflow-y-auto">
          {editing ? <HistoryButton model="Experience" docId={editing.id} /> : null}
          <Select label="Type" value={form.type || 'work'} onChange={(event) => setField('type', event.target.value)}>{['internship', 'training', 'work', 'freelance'].map((item) => <option key={item} value={item}>{item}</option>)}</Select>
          <Input label="Organization" value={form.organization || ''} onChange={(event) => setField('organization', event.target.value)} />
          <LTextField label="Role" value={form.role} onChange={(value) => setField('role', value)} multiline={false} />
          <Input label="Location" value={form.location || ''} onChange={(event) => setField('location', event.target.value)} />
          <div className="grid grid-cols-2 gap-3"><Input label="Start date" type="date" value={form.startDate || ''} onChange={(event) => setField('startDate', event.target.value)} /><Input label="End date" type="date" value={form.endDate || ''} disabled={form.isCurrent} onChange={(event) => setField('endDate', event.target.value)} /></div>
          <label className="flex items-center gap-2"><input type="checkbox" checked={Boolean(form.isCurrent)} onChange={(event) => setField('isCurrent', event.target.checked)} />Currently working here</label>
          <Input label="Responsibilities" value={(form.responsibilities || []).join('\n')} onChange={(event) => setField('responsibilities', event.target.value.split('\n').filter(Boolean))} />
          <Input label="Technologies" value={(form.technologies || []).join(', ')} onChange={(event) => setField('technologies', event.target.value.split(',').map((item) => item.trim()).filter(Boolean))} />
          {formError ? <p role="alert" className="text-sm text-red-500">{formError}</p> : null}
          <div className="flex justify-end gap-2"><Button variant="secondary" onClick={() => setModal(false)}>{t('common.cancel')}</Button><Button onClick={save}>{t('common.save')}</Button></div>
        </div>
      </Modal>
      <ConfirmDialog open={Boolean(pendingDelete)} title={t('common.delete')} message={pendingDelete?.organization || ''} onClose={() => setPendingDelete(null)} onConfirm={remove} />
    </main>
  )
}
