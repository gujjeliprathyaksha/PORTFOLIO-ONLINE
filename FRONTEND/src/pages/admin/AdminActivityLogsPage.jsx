import { useEffect, useState } from 'react'
import { getActivityLogs } from '../../services/activityLogs.js'
import { normaliseError } from '../../services/http.js'
import { Card, EmptyState, ErrorState, Input, Pagination, Skeleton } from '../../components/ui/UI.jsx'
import DataTable from '../../components/admin/DataTable.jsx'

export default function AdminActivityLogsPage() {
  const [filters, setFilters] = useState({ actor: '', action: '', from: '', to: '', page: 1 })
  const [state, setState] = useState({ loading: true, data: [], meta: null, error: null })

  const load = async () => {
    setState((current) => ({ ...current, loading: true, error: null }))
    try {
      const result = await getActivityLogs({ ...filters, limit: 10 })
      setState({ loading: false, data: result.data || [], meta: result.meta, error: null })
    } catch (error) {
      setState({ loading: false, data: [], meta: null, error: normaliseError(error) })
    }
  }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { load() }, [filters.actor, filters.action, filters.from, filters.to, filters.page])

  const setFilter = (key, value) => setFilters((current) => ({ ...current, [key]: value, page: key === 'page' ? value : 1 }))
  const actionLabels = {
    'profile.update': 'Updated profile',
    'skill.create': 'Created skill',
    'skill.update': 'Updated skill',
    'project.update': 'Updated project',
    'blog.publish': 'Published blog',
  }
  const columns = [
    { key: 'actor', header: 'Actor', render: (row) => row.actorName || row.actor || '-' },
    { key: 'action', header: 'Action', render: (row) => actionLabels[row.action] || row.action?.replaceAll('.', ' ') },
    { key: 'target', header: 'Target', render: (row) => row.targetName || row.target || '-' },
    { key: 'createdAt', header: 'Date', render: (row) => row.createdAt ? new Date(row.createdAt).toLocaleString() : '-' },
  ]
  return (
    <main>
      <h1 className="page-title">Activity logs</h1>
      <Card className="mt-6 grid gap-3 md:grid-cols-4"><Input label="Actor" value={filters.actor} onChange={(event) => setFilter('actor', event.target.value)} /><Input label="Action" value={filters.action} onChange={(event) => setFilter('action', event.target.value)} /><Input label="From" type="date" value={filters.from} onChange={(event) => setFilter('from', event.target.value)} /><Input label="To" type="date" value={filters.to} onChange={(event) => setFilter('to', event.target.value)} /></Card>
      {state.loading ? <div className="mt-6"><Skeleton className="h-64" /></div> : null}
      {state.error ? <div className="mt-6"><ErrorState message={state.error.message} onRetry={load} /></div> : null}
      {!state.loading && !state.error && state.data.length === 0 ? <div className="mt-6"><EmptyState /></div> : null}
      {!state.loading && state.data.length > 0 ? <Card className="mt-6"><DataTable columns={columns} rows={state.data} />{state.meta ? <div className="mt-5"><Pagination page={state.meta.page} totalPages={state.meta.totalPages} onPageChange={(page) => setFilter('page', page)} /></div> : null}</Card> : null}
    </main>
  )
}
