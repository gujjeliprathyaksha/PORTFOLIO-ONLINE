import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import toast from 'react-hot-toast'
import { createProject, deleteProject, getAdminProjects, setProjectVisibility } from '../../services/projects.js'
import { normaliseError } from '../../services/http.js'
import { Badge, Button, Card, ConfirmDialog, EmptyState, ErrorState, Input, Modal, Select, Skeleton } from '../../components/ui/UI.jsx'
import DataTable from '../../components/admin/DataTable.jsx'
import { t } from '../../i18n'

export default function AdminProjectsPage() {
  const [state, setState] = useState({ loading: true, data: [], error: null })
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState('')
  const [createOpen, setCreateOpen] = useState(false)
  const [title, setTitle] = useState('')
  const [pendingDelete, setPendingDelete] = useState(null)

  const load = async () => {
    setState((current) => ({ ...current, loading: true, error: null }))
    try {
      const result = await getAdminProjects({ search, category })
      setState({ loading: false, data: result.data || [], error: null })
    } catch (error) {
      setState({ loading: false, data: [], error: normaliseError(error) })
    }
  }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { load() }, [])

  const rows = useMemo(() => state.data.filter((project) =>
    (!search || project.title?.toLowerCase().includes(search.toLowerCase())) &&
    (!category || project.category === category),
  ), [state.data, search, category])

  const toggleVisibility = async (project) => {
    try {
      await setProjectVisibility(project.id, !project.isVisible)
      toast.success(t('common.save'))
      await load()
    } catch (error) {
      toast.error(normaliseError(error).message)
    }
  }

  const create = async () => {
    if (!title.trim()) return
    try {
      await createProject({
        title: { en: title.trim() },
        slug: title.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, ''),
        status: 'draft',
        category: category || 'web',
        techStack: [],
        features: [],
        screenshots: [],
        challenges: [],
        isFeatured: false,
      })
      toast.success(t('common.create'))
      setCreateOpen(false)
      setTitle('')
      await load()
    } catch (error) {
      toast.error(normaliseError(error).message)
    }
  }

  const remove = async () => {
    try {
      await deleteProject(pendingDelete.id)
      toast.success(t('common.delete'))
      setPendingDelete(null)
      await load()
    } catch (error) {
      toast.error(normaliseError(error).message)
    }
  }

  const columns = [
    { key: 'title', header: t('project.explorer'), render: (row) => <Link className="font-semibold text-accent" to={`/admin/projects/${row.id}`}>{typeof row.title === 'object' ? row.title.en : row.title}</Link> },
    { key: 'category', header: t('admin.category'), render: (row) => <Badge tone="neutral">{row.category || '-'}</Badge> },
    { key: 'status', header: t('admin.status') },
    { key: 'visible', header: t('common.visible'), render: (row) => <button type="button" role="switch" aria-checked={row.isVisible} onClick={() => toggleVisibility(row)} className={`h-6 w-11 rounded-full p-1 ${row.isVisible ? 'bg-accent' : 'bg-border'}`}><span className={`block h-4 w-4 rounded-full bg-white ${row.isVisible ? 'translate-x-5' : ''}`} /></button> },
    { key: 'featured', header: t('project.featured'), render: (row) => <span>{row.isFeatured ? '★' : '☆'}</span> },
    { key: 'actions', header: '', render: (row) => <Button variant="danger" onClick={() => setPendingDelete(row)}>{t('common.delete')}</Button> },
  ]

  return (
    <main>
      <div className="flex items-end justify-between gap-4"><h1 className="page-title">{t('nav.projects')}</h1><Button onClick={() => setCreateOpen(true)}>{t('common.create')}</Button></div>
      <Card className="mt-6 grid gap-3 md:grid-cols-[1fr_220px]"><Input label={t('common.search')} value={search} onChange={(event) => setSearch(event.target.value)} /><Select label={t('admin.category')} value={category} onChange={(event) => setCategory(event.target.value)}><option value="">All</option><option value="web">Web</option><option value="mobile">Mobile</option><option value="ai">AI</option></Select></Card>
      {state.loading ? <div className="mt-6"><Skeleton className="h-64" /></div> : null}
      {state.error ? <div className="mt-6"><ErrorState message={state.error.message} onRetry={load} /></div> : null}
      {!state.loading && !state.error && rows.length === 0 ? <div className="mt-6"><EmptyState /></div> : null}
      {!state.loading && rows.length > 0 ? <Card className="mt-6"><DataTable columns={columns} rows={rows} /></Card> : null}
      <Modal open={createOpen} title={t('common.create')} onClose={() => setCreateOpen(false)}><div className="space-y-4"><Input label={t('project.explorer')} value={title} onChange={(event) => setTitle(event.target.value)} /><div className="flex justify-end gap-2"><Button variant="secondary" onClick={() => setCreateOpen(false)}>{t('common.cancel')}</Button><Button onClick={create}>{t('common.create')}</Button></div></div></Modal>
      <ConfirmDialog open={Boolean(pendingDelete)} title={t('common.delete')} message={pendingDelete?.title?.en || pendingDelete?.title || ''} onClose={() => setPendingDelete(null)} onConfirm={remove} />
    </main>
  )
}
