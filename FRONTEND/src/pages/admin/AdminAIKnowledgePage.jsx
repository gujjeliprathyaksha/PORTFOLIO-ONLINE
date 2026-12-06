import { useEffect, useState } from 'react'
import toast from 'react-hot-toast'
import { createKnowledge, deleteKnowledge, getKnowledge, setKnowledgeVisibility, updateKnowledge } from '../../services/ai.js'
import { normaliseError } from '../../services/http.js'
import { Button, Card, ConfirmDialog, EmptyState, ErrorState, Input, Modal, Skeleton, Textarea } from '../../components/ui/UI.jsx'
import DataTable from '../../components/admin/DataTable.jsx'
import { t } from '../../i18n'

export default function AdminAIKnowledgePage() {
  const [state, setState] = useState({ loading: true, data: [], error: null })
  const [modal, setModal] = useState(false)
  const [editing, setEditing] = useState(null)
  const [form, setForm] = useState({ title: '', content: '', isVisible: true })
  const [pendingDelete, setPendingDelete] = useState(null)

  const load = async () => {
    setState((current) => ({ ...current, loading: true, error: null }))
    try {
      const result = await getKnowledge()
      setState({ loading: false, data: result.data || [], error: null })
    } catch (error) {
      setState({ loading: false, data: [], error: normaliseError(error) })
    }
  }
  useEffect(() => { load() }, [])

  const openCreate = () => { setEditing(null); setForm({ title: '', content: '', isVisible: true }); setModal(true) }
  const openEdit = (item) => { setEditing(item); setForm({ ...item }); setModal(true) }

  const save = async () => {
    if (!form.title.trim() || !form.content.trim()) return
    if (form.content.length > 2000) return
    try {
      if (editing) await updateKnowledge(editing.id, form)
      else await createKnowledge(form)
      toast.success(t('common.save'))
      setModal(false)
      await load()
    } catch (error) {
      toast.error(normaliseError(error).message)
    }
  }

  const toggle = async (item) => {
    try { await setKnowledgeVisibility(item.id, !item.isVisible); toast.success(t('common.save')); await load() } catch (error) { toast.error(normaliseError(error).message) }
  }
  const remove = async () => {
    try { await deleteKnowledge(pendingDelete.id); toast.success(t('common.delete')); setPendingDelete(null); await load() } catch (error) { toast.error(normaliseError(error).message) }
  }

  const columns = [
    { key: 'title', header: 'Title' },
    { key: 'content', header: 'Content', render: (row) => <span className="line-clamp-2">{row.content}</span> },
    { key: 'visible', header: t('common.visible'), render: (row) => <button type="button" role="switch" aria-checked={row.isVisible} onClick={() => toggle(row)} className={`h-6 w-11 rounded-full p-1 ${row.isVisible ? 'bg-accent' : 'bg-border'}`}><span className={`block h-4 w-4 rounded-full bg-white ${row.isVisible ? 'translate-x-5' : ''}`} /></button> },
    { key: 'actions', header: '', render: (row) => <div className="flex gap-1"><Button variant="secondary" onClick={() => openEdit(row)}>{t('common.edit')}</Button><Button variant="danger" onClick={() => setPendingDelete(row)}>{t('common.delete')}</Button></div> },
  ]

  return (
    <main>
      <div className="flex flex-wrap items-end justify-between gap-4"><h1 className="page-title">AI knowledge</h1><Button onClick={openCreate}>{t('common.create')}</Button></div>
      <Card className="mt-6"><p className="text-sm text-muted">Visible entries become facts the assistant may use.</p></Card>
      {state.loading ? <div className="mt-6"><Skeleton className="h-64" /></div> : null}
      {state.error ? <div className="mt-6"><ErrorState message={state.error.message} onRetry={load} /></div> : null}
      {!state.loading && !state.error && state.data.length === 0 ? <div className="mt-6"><EmptyState /></div> : null}
      {!state.loading && state.data.length > 0 ? <Card className="mt-6"><DataTable columns={columns} rows={state.data} /></Card> : null}
      <Modal open={modal} title={editing ? t('common.edit') : t('common.create')} onClose={() => setModal(false)}>
        <div className="space-y-4"><Input label="Title" value={form.title} onChange={(event) => setForm((current) => ({ ...current, title: event.target.value }))} /><Textarea label="Content" value={form.content} onChange={(event) => setForm((current) => ({ ...current, content: event.target.value.slice(0, 2000) }))} /><p className="text-right text-xs text-muted">{form.content.length} / 2000</p><label className="flex items-center gap-2"><input type="checkbox" checked={Boolean(form.isVisible)} onChange={(event) => setForm((current) => ({ ...current, isVisible: event.target.checked }))} />Visible</label><div className="flex justify-end gap-2"><Button variant="secondary" onClick={() => setModal(false)}>{t('common.cancel')}</Button><Button onClick={save} disabled={!form.title.trim() || !form.content.trim()}>{t('common.save')}</Button></div></div>
      </Modal>
      <ConfirmDialog open={Boolean(pendingDelete)} title={t('common.delete')} message={pendingDelete?.title || ''} onClose={() => setPendingDelete(null)} onConfirm={remove} />
    </main>
  )
}
