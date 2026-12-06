import { useEffect, useMemo, useState } from 'react'
import toast from 'react-hot-toast'
import { createEducation, deleteEducation, getAdminEducation, reorderEducation, setEducationVisibility, updateEducation } from '../../services/education.js'
import { normaliseError } from '../../services/http.js'
import { Badge, Button, Card, ConfirmDialog, EmptyState, ErrorState, Input, Modal, Select, Skeleton } from '../../components/ui/UI.jsx'
import DataTable from '../../components/admin/DataTable.jsx'
import LTextField from '../../components/admin/LTextField.jsx'
import { useResource } from '../../hooks/useResource.js'
import { formatEducationGrade, validateEducationYears, formatEndYear } from '../../utils/education.js'
import { t } from '../../i18n'
import HistoryButton from '../../components/admin/HistoryButton.jsx'

export default function AdminEducationPage() {
  const resource = useResource()
  const [search, setSearch] = useState('')
  const [modal, setModal] = useState(false)
  const [editing, setEditing] = useState(null)
  const [pendingDelete, setPendingDelete] = useState(null)
  const [form, setForm] = useState({})
  const [formError, setFormError] = useState('')

  const load = async () => {
    try { await resource.run(() => getAdminEducation()) } catch (error) { toast.error(error.message) }
  }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { load() }, [])

  const openCreate = () => { setEditing(null); setForm({ level: 'graduation', institution: '', course: { en: '' }, department: '', startYear: '', endYear: '', grade: '', gradeType: 'CGPA', achievements: '', description: { en: '' }, isVisible: true }); setFormError(''); setModal(true) }
  const openEdit = (row) => { setEditing(row); setForm({ ...row }); setFormError(''); setModal(true) }
  const setField = (key, value) => setForm((current) => ({ ...current, [key]: value }))

  const save = async () => {
    const yearError = validateEducationYears(form.startYear, form.endYear)
    if (!form.institution?.trim()) { setFormError(t('common.error')); return }
    if (yearError) { setFormError(yearError); return }
    try {
      if (editing) await updateEducation(editing.id, form)
      else await createEducation(form)
      toast.success(t('common.save'))
      setModal(false)
      await load()
    } catch (error) { toast.error(normaliseError(error).message) }
  }

  const toggle = async (row) => {
    try { await setEducationVisibility(row.id, !row.isVisible); toast.success(t('common.save')); await load() } catch (error) { toast.error(normaliseError(error).message) }
  }
  const move = async (row, direction) => {
    const index = resource.items.findIndex((item) => item.id === row.id)
    const target = resource.items[index + direction]
    if (!target) return
    const items = resource.items.map((item) => item.id === row.id ? { id: item.id, order: target.order } : item.id === target.id ? { id: item.id, order: row.order } : { id: item.id, order: item.order })
    try { await reorderEducation(items); await load(); toast.success(t('common.save')) } catch (error) { toast.error(normaliseError(error).message) }
  }
  const remove = async () => {
    try { await deleteEducation(pendingDelete.id); toast.success(t('common.delete')); setPendingDelete(null); await load() } catch (error) { toast.error(normaliseError(error).message) }
  }
  const rows = useMemo(() => resource.items.filter((item) => !search || `${item.institution} ${item.level}`.toLowerCase().includes(search.toLowerCase())).sort((a, b) => (a.order || 0) - (b.order || 0)), [resource.items, search])
  const columns = [
    { key: 'institution', header: 'Institution' },
    { key: 'level', header: 'Level', render: (row) => <Badge tone="neutral">{row.level}</Badge> },
    { key: 'years', header: 'Years', render: (row) => `${row.startYear || ''} - ${formatEndYear(row.endYear)}` },
    { key: 'grade', header: 'Grade', render: (row) => formatEducationGrade(row.grade, row.gradeType) },
    { key: 'visible', header: t('common.visible'), render: (row) => <button type="button" role="switch" aria-checked={row.isVisible} onClick={() => toggle(row)} className={`h-6 w-11 rounded-full p-1 ${row.isVisible ? 'bg-accent' : 'bg-border'}`}><span className={`block h-4 w-4 rounded-full bg-white ${row.isVisible ? 'translate-x-5' : ''}`} /></button> },
    { key: 'actions', header: '', render: (row) => <div className="flex gap-1"><Button variant="ghost" onClick={() => move(row, -1)}>{t('common.moveUp')}</Button><Button variant="ghost" onClick={() => move(row, 1)}>{t('common.moveDown')}</Button><Button variant="secondary" onClick={() => openEdit(row)}>{t('common.edit')}</Button><Button variant="danger" onClick={() => setPendingDelete(row)}>{t('common.delete')}</Button></div> },
  ]
  return (
    <main>
      <div className="flex items-end justify-between gap-4"><h1 className="page-title">{t('nav.education')}</h1><Button onClick={openCreate}>{t('common.create')}</Button></div>
      <Card className="mt-6"><Input label={t('common.search')} value={search} onChange={(event) => setSearch(event.target.value)} /></Card>
      {resource.loading ? <div className="mt-6"><Skeleton className="h-64" /></div> : null}
      {resource.error ? <div className="mt-6"><ErrorState message={resource.error.message} onRetry={load} /></div> : null}
      {!resource.loading && !resource.error && rows.length === 0 ? <div className="mt-6"><EmptyState /></div> : null}
      {!resource.loading && rows.length > 0 ? <Card className="mt-6"><DataTable columns={columns} rows={rows} /></Card> : null}
      <Modal open={modal} title={editing ? t('common.edit') : t('common.create')} onClose={() => setModal(false)}>
        <div className="grid max-h-[70vh] gap-4 overflow-y-auto">
          {editing ? <HistoryButton model="Education" docId={editing.id} /> : null}
          <Select label="Level" value={form.level || 'school'} onChange={(event) => setField('level', event.target.value)}><option value="school">school</option><option value="intermediate">intermediate</option><option value="graduation">graduation</option><option value="postgraduation">postgraduation</option><option value="other">other</option></Select>
          <Input label="Institution" value={form.institution || ''} onChange={(event) => setField('institution', event.target.value)} />
          <LTextField label="Course" value={form.course} onChange={(value) => setField('course', value)} multiline={false} />
          <Input label="Department" value={form.department || ''} onChange={(event) => setField('department', event.target.value)} />
          <div className="grid grid-cols-2 gap-3"><Input label="Start year" type="number" value={form.startYear || ''} onChange={(event) => setField('startYear', event.target.value)} /><Input label="End year" type="number" value={form.endYear || ''} onChange={(event) => setField('endYear', event.target.value)} /></div>
          <div className="grid grid-cols-2 gap-3"><Input label="Grade" value={form.grade || ''} onChange={(event) => setField('grade', event.target.value)} /><Select label="Grade type" value={form.gradeType || 'grade'} onChange={(event) => setField('gradeType', event.target.value)}><option value="CGPA">CGPA</option><option value="percentage">Percentage</option><option value="grade">Grade</option></Select></div>
          <Input label="Achievements" value={form.achievements || ''} onChange={(event) => setField('achievements', event.target.value)} />
          <LTextField label="Description" value={form.description} onChange={(value) => setField('description', value)} />
          {formError ? <p role="alert" className="text-sm text-red-500">{formError}</p> : null}
          <div className="flex justify-end gap-2"><Button variant="secondary" onClick={() => setModal(false)}>{t('common.cancel')}</Button><Button onClick={save}>{t('common.save')}</Button></div>
        </div>
      </Modal>
      <ConfirmDialog open={Boolean(pendingDelete)} title={t('common.delete')} message={pendingDelete?.institution || ''} onClose={() => setPendingDelete(null)} onConfirm={remove} />
    </main>
  )
}
