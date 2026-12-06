import { useEffect, useMemo, useState } from 'react'
import toast from 'react-hot-toast'
import { createCertificate, deleteCertificate, getAdminCertificates, reorderCertificates, setCertificateVisibility, updateCertificate } from '../../services/certificates.js'
import { normaliseError } from '../../services/http.js'
import { Badge, Button, Card, ConfirmDialog, EmptyState, ErrorState, Input, Modal, Select, Skeleton } from '../../components/ui/UI.jsx'
import DataTable from '../../components/admin/DataTable.jsx'
import LTextField from '../../components/admin/LTextField.jsx'
import ImageUploader from '../../components/uploads/ImageUploader.jsx'
import { useResource } from '../../hooks/useResource.js'
import { isHttpUrl } from '../../utils/education.js'
import { t } from '../../i18n'
import HistoryButton from '../../components/admin/HistoryButton.jsx'

export default function AdminCertificatesPage() {
  const resource = useResource()
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState('')
  const [modal, setModal] = useState(false)
  const [editing, setEditing] = useState(null)
  const [pendingDelete, setPendingDelete] = useState(null)
  const [form, setForm] = useState({})
  const [formError, setFormError] = useState('')

  const load = async () => {
    try { await resource.run(() => getAdminCertificates()) } catch (error) { toast.error(error.message) }
  }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { load() }, [])
  const setField = (key, value) => setForm((current) => ({ ...current, [key]: value }))
  const openCreate = () => { setEditing(null); setForm({ title: { en: '' }, issuer: '', issueDate: '', credentialId: '', verificationUrl: '', image: null, file: null, category: '', isVisible: true }); setFormError(''); setModal(true) }
  const openEdit = (row) => { setEditing(row); setForm({ ...row }); setFormError(''); setModal(true) }

  const save = async () => {
    if (!form.title?.en?.trim() || !form.issuer?.trim()) { setFormError(t('common.error')); return }
    if (!isHttpUrl(form.verificationUrl)) { setFormError('Verification URL must use http or https'); return }
    try {
      if (editing) await updateCertificate(editing.id, form)
      else await createCertificate(form)
      toast.success(t('common.save'))
      setModal(false)
      await load()
    } catch (error) { toast.error(normaliseError(error).message) }
  }
  const toggle = async (row) => {
    try { await setCertificateVisibility(row.id, !row.isVisible); toast.success(t('common.save')); await load() } catch (error) { toast.error(normaliseError(error).message) }
  }
  const move = async (row, direction) => {
    const index = resource.items.findIndex((item) => item.id === row.id)
    const target = resource.items[index + direction]
    if (!target) return
    const items = resource.items.map((item) => item.id === row.id ? { id: item.id, order: target.order } : item.id === target.id ? { id: item.id, order: row.order } : { id: item.id, order: item.order })
    try { await reorderCertificates(items); await load(); toast.success(t('common.save')) } catch (error) { toast.error(normaliseError(error).message) }
  }
  const remove = async () => {
    try { await deleteCertificate(pendingDelete.id); toast.success(t('common.delete')); setPendingDelete(null); await load() } catch (error) { toast.error(normaliseError(error).message) }
  }
  const categories = [...new Set(resource.items.map((item) => item.category).filter(Boolean))]
  const rows = useMemo(() => resource.items.filter((item) => (!search || `${typeof item.title === 'object' ? item.title.en : item.title} ${item.issuer || ''}`.toLowerCase().includes(search.toLowerCase())) && (!category || item.category === category)), [resource.items, search, category])
  const columns = [
    { key: 'title', header: t('admin.name'), render: (row) => typeof row.title === 'object' ? row.title.en : row.title },
    { key: 'issuer', header: 'Issuer' },
    { key: 'category', header: t('admin.category'), render: (row) => <Badge tone="neutral">{row.category || '-'}</Badge> },
    { key: 'visible', header: t('common.visible'), render: (row) => <button type="button" role="switch" aria-checked={row.isVisible} onClick={() => toggle(row)} className={`h-6 w-11 rounded-full p-1 ${row.isVisible ? 'bg-accent' : 'bg-border'}`}><span className={`block h-4 w-4 rounded-full bg-white ${row.isVisible ? 'translate-x-5' : ''}`} /></button> },
    { key: 'actions', header: '', render: (row) => <div className="flex gap-1"><Button variant="ghost" onClick={() => move(row, -1)}>{t('common.moveUp')}</Button><Button variant="ghost" onClick={() => move(row, 1)}>{t('common.moveDown')}</Button><Button variant="secondary" onClick={() => openEdit(row)}>{t('common.edit')}</Button><Button variant="danger" onClick={() => setPendingDelete(row)}>{t('common.delete')}</Button></div> },
  ]
  return (
    <main>
      <div className="flex items-end justify-between gap-4"><h1 className="page-title">{t('nav.certificates')}</h1><Button onClick={openCreate}>{t('common.create')}</Button></div>
      <Card className="mt-6 grid gap-3 md:grid-cols-[1fr_220px]"><Input label={t('common.search')} value={search} onChange={(event) => setSearch(event.target.value)} /><Select label={t('admin.category')} value={category} onChange={(event) => setCategory(event.target.value)}><option value="">All</option>{categories.map((item) => <option key={item} value={item}>{item}</option>)}</Select></Card>
      {resource.loading ? <div className="mt-6"><Skeleton className="h-64" /></div> : null}
      {resource.error ? <div className="mt-6"><ErrorState message={resource.error.message} onRetry={load} /></div> : null}
      {!resource.loading && !resource.error && rows.length === 0 ? <div className="mt-6"><EmptyState /></div> : null}
      {!resource.loading && rows.length > 0 ? <Card className="mt-6"><DataTable columns={columns} rows={rows} /></Card> : null}
      <Modal open={modal} title={editing ? t('common.edit') : t('common.create')} onClose={() => setModal(false)}>
        <div className="grid max-h-[70vh] gap-4 overflow-y-auto">
          {editing ? <HistoryButton model="Certificate" docId={editing.id} /> : null}
          <LTextField label="Title" value={form.title} onChange={(value) => setField('title', value)} multiline={false} />
          <Input label="Issuer" value={form.issuer || ''} onChange={(event) => setField('issuer', event.target.value)} />
          <Input label="Issue date" type="date" value={form.issueDate || ''} onChange={(event) => setField('issueDate', event.target.value)} />
          <Input label="Credential ID" value={form.credentialId || ''} onChange={(event) => setField('credentialId', event.target.value)} />
          <Input label="Verification URL" type="url" value={form.verificationUrl || ''} onChange={(event) => setField('verificationUrl', event.target.value)} />
          <Input label={t('admin.category')} value={form.category || ''} onChange={(event) => setField('category', event.target.value)} />
          <div><p className="mb-2 text-sm font-medium">Image</p><ImageUploader value={form.image} onChange={(asset) => setField('image', asset)} folder="certificates" /></div>
          <div><p className="mb-2 text-sm font-medium">File</p><ImageUploader value={form.file} onChange={(asset) => setField('file', asset)} folder="certificates/files" accept="pdf" /></div>
          {formError ? <p role="alert" className="text-sm text-red-500">{formError}</p> : null}
          <div className="flex justify-end gap-2"><Button variant="secondary" onClick={() => setModal(false)}>{t('common.cancel')}</Button><Button onClick={save}>{t('common.save')}</Button></div>
        </div>
      </Modal>
      <ConfirmDialog open={Boolean(pendingDelete)} title={t('common.delete')} message={typeof pendingDelete?.title === 'object' ? pendingDelete.title.en : pendingDelete?.title || ''} onClose={() => setPendingDelete(null)} onConfirm={remove} />
    </main>
  )
}
