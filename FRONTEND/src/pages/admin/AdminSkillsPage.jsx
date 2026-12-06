import { useEffect, useMemo, useState } from 'react'
import { useForm } from 'react-hook-form'
import toast from 'react-hot-toast'
import { createSkill, deleteSkill, getAdminSkills, reorderSkills, setSkillVisibility, updateSkill } from '../../services/skills.js'
import { normaliseError } from '../../services/http.js'
import { Badge, Button, Card, ConfirmDialog, EmptyState, ErrorState, Input, Modal, Select, Skeleton } from '../../components/ui/UI.jsx'
import DataTable from '../../components/admin/DataTable.jsx'
import { t } from '../../i18n'
import { useResource } from '../../hooks/useResource.js'
import HistoryButton from '../../components/admin/HistoryButton.jsx'

const categories = ['frontend', 'backend', 'database', 'programming', 'tools', 'soft']

export default function AdminSkillsPage() {
  const resource = useResource()
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState('')
  const [page] = useState(1)
  const [modal, setModal] = useState(false)
  const [editing, setEditing] = useState(null)
  const [pendingDelete, setPendingDelete] = useState(null)
  const { register, handleSubmit, reset, formState: { errors } } = useForm()

  const load = async () => {
    try {
      const result = await resource.run(() => getAdminSkills({ page, limit: 10, search, category }))
      return result
    } catch (error) {
      toast.error(error.message)
    }
  }

  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { load() }, [page])

  const openCreate = () => {
    setEditing(null)
    reset({ name: '', category: 'frontend', level: 50, levelLabel: '', status: 'using', icon: 'code' })
    setModal(true)
  }

  const openEdit = (skill) => {
    setEditing(skill)
    reset(skill)
    setModal(true)
  }

  const save = async (values) => {
    try {
      if (editing) await updateSkill(editing.id, values)
      else await createSkill(values)
      toast.success(t('common.save'))
      setModal(false)
      await load()
    } catch (error) {
      toast.error(normaliseError(error).message)
    }
  }

  const remove = async () => {
    try {
      await deleteSkill(pendingDelete.id)
      toast.success(t('common.delete'))
      setPendingDelete(null)
      await load()
    } catch (error) {
      toast.error(normaliseError(error).message)
    }
  }

  const toggleVisibility = async (skill) => {
    try {
      await setSkillVisibility(skill.id, !skill.isVisible)
      toast.success(t('common.save'))
      await load()
    } catch (error) {
      toast.error(normaliseError(error).message)
    }
  }

  const move = async (skill, direction) => {
    const visibleIndex = resource.items.findIndex((item) => item.id === skill.id)
    const target = resource.items[visibleIndex + direction]
    if (!target) return
    const items = resource.items.map((item) => {
      if (item.id === skill.id) return { id: item.id, order: target.order }
      if (item.id === target.id) return { id: item.id, order: skill.order }
      return { id: item.id, order: item.order }
    })
    try {
      await reorderSkills(items)
      toast.success(t('common.save'))
      await load()
    } catch (error) {
      toast.error(normaliseError(error).message)
    }
  }

  const rows = useMemo(() => resource.items.filter((item) =>
    (!search || item.name.toLowerCase().includes(search.toLowerCase())) &&
    (!category || item.category === category),
  ), [resource.items, search, category])

  const columns = [
    { key: 'name', header: t('admin.name') },
    { key: 'category', header: t('admin.category'), render: (row) => <Badge tone="neutral">{row.category}</Badge> },
    { key: 'level', header: t('admin.level'), render: (row) => `${row.level}%` },
    { key: 'status', header: t('admin.status') },
    { key: 'visible', header: t('common.visible'), render: (row) => <button type="button" role="switch" aria-checked={row.isVisible} onClick={() => toggleVisibility(row)} className={`h-6 w-11 rounded-full p-1 ${row.isVisible ? 'bg-accent' : 'bg-border'}`} aria-label={`${row.name} ${t('common.visible')}`}><span className={`block h-4 w-4 rounded-full bg-white transition ${row.isVisible ? 'translate-x-5' : ''}`} /></button> },
    { key: 'actions', header: '', render: (row) => (
      <div className="flex gap-1">
        <Button variant="ghost" onClick={() => move(row, -1)} aria-label={t('common.moveUp')}>{t('common.moveUp')}</Button>
        <Button variant="ghost" onClick={() => move(row, 1)} aria-label={t('common.moveDown')}>{t('common.moveDown')}</Button>
        <Button variant="secondary" onClick={() => openEdit(row)}>{t('common.edit')}</Button>
        <Button variant="danger" onClick={() => setPendingDelete(row)}>{t('common.delete')}</Button>
        <HistoryButton model="Skill" docId={row.id} />
      </div>
    ) },
  ]

  return (
    <main>
      <div className="flex items-end justify-between gap-4"><h1 className="page-title">{t('admin.skills')}</h1><Button onClick={openCreate}>{t('common.create')}</Button></div>
      <Card className="mt-6">
        <div className="grid gap-3 md:grid-cols-[1fr_220px]">
          <Input label={t('common.search')} value={search} onChange={(event) => setSearch(event.target.value)} />
          <Select label={t('admin.category')} value={category} onChange={(event) => setCategory(event.target.value)}><option value="">All</option>{categories.map((item) => <option key={item} value={item}>{item}</option>)}</Select>
        </div>
      </Card>
      {resource.loading ? <div className="mt-6"><Skeleton className="h-64" /></div> : null}
      {resource.error ? <div className="mt-6"><ErrorState message={resource.error.message} onRetry={load} /></div> : null}
      {!resource.loading && !resource.error && rows.length === 0 ? <div className="mt-6"><EmptyState /></div> : null}
      {!resource.loading && rows.length > 0 ? <Card className="mt-6"><DataTable columns={columns} rows={rows} /></Card> : null}
      <Modal open={modal} title={editing ? t('common.edit') : t('common.create')} onClose={() => setModal(false)}>
        <form className="grid gap-4" onSubmit={handleSubmit(save)}>
          <Input label={t('admin.name')} error={errors.name?.message} {...register('name', { required: t('common.error') })} />
          <Select label={t('admin.category')} {...register('category')}>{categories.map((item) => <option key={item} value={item}>{item}</option>)}</Select>
          <Input label={t('admin.level')} type="number" min="0" max="100" {...register('level', { valueAsNumber: true })} />
          <Input label={t('admin.levelLabel')} {...register('levelLabel')} />
          <Select label={t('admin.status')} {...register('status')}><option value="using">using</option><option value="learning">learning</option><option value="mastered">mastered</option></Select>
          <Input label={t('admin.icon')} {...register('icon')} />
          <div className="flex justify-end gap-2"><Button type="button" variant="secondary" onClick={() => setModal(false)}>{t('common.cancel')}</Button><Button type="submit">{t('common.save')}</Button></div>
        </form>
      </Modal>
      <ConfirmDialog open={Boolean(pendingDelete)} title={t('common.delete')} message={pendingDelete?.name || ''} onClose={() => setPendingDelete(null)} onConfirm={remove} />
    </main>
  )
}
