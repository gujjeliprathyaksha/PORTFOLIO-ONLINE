import { useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import toast from 'react-hot-toast'
import { compareContentVersions, getContentVersions, restoreContentVersion } from '../../services/contentVersions.js'
import { normaliseError } from '../../services/http.js'
import { Badge, Button, Card, ConfirmDialog, EmptyState, ErrorState, Skeleton } from '../../components/ui/UI.jsx'
import { changedComparisonFields } from '../../utils/analytics.js'

export default function AdminHistoryPage() {
  const [searchParams] = useSearchParams()
  const model = searchParams.get('model') || ''
  const docId = searchParams.get('docId') || ''
  const [versions, setVersions] = useState({ loading: true, data: [], error: null })
  const [selected, setSelected] = useState([])
  const [comparison, setComparison] = useState({ loading: false, data: null, error: null })
  const [restoreId, setRestoreId] = useState(null)

  const load = async () => {
    setVersions((current) => ({ ...current, loading: true, error: null }))
    try {
      const result = await getContentVersions({ model, docId })
      setVersions({ loading: false, data: result.data || [], error: null })
    } catch (error) {
      setVersions({ loading: false, data: [], error: normaliseError(error) })
    }
  }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { if (model && docId) load() }, [model, docId])

  const toggleVersion = (id) => {
    setSelected((current) => current.includes(id) ? current.filter((item) => item !== id) : current.length < 2 ? [...current, id] : [current[1], id])
  }

  const compare = async () => {
    if (selected.length !== 2) return
    setComparison({ loading: true, data: null, error: null })
    try {
      const result = await compareContentVersions(selected[0], selected[1])
      setComparison({ loading: false, data: result.data, error: null })
    } catch (error) {
      setComparison({ loading: false, data: null, error: normaliseError(error) })
    }
  }

  const restore = async () => {
    try {
      await restoreContentVersion(restoreId)
      toast.success('Version restored')
      setRestoreId(null)
      await load()
    } catch (error) {
      toast.error(normaliseError(error).message)
      setRestoreId(null)
    }
  }

  const changedFields = useMemo(() => changedComparisonFields(comparison.data), [comparison.data])

  return (
    <main>
      <h1 className="page-title">Content history</h1>
      {!model || !docId ? <div className="mt-6"><Card><p className="text-muted">Select model and document to view history.</p></Card></div> : null}
      {versions.loading ? <div className="mt-6"><Skeleton className="h-64" /></div> : null}
      {versions.error ? <div className="mt-6"><ErrorState message={versions.error.message} onRetry={load} /></div> : null}
      {!versions.loading && !versions.error && versions.data.length === 0 ? <div className="mt-6"><EmptyState /></div> : null}
      {versions.data.length > 0 ? (
        <>
          <div className="mt-6 grid gap-3 md:grid-cols-2">{versions.data.map((version) => <button key={version.id} type="button" onClick={() => toggleVersion(version.id)} className={`rounded-2xl border p-4 text-left ${selected.includes(version.id) ? 'border-accent bg-accent/5' : 'border-border bg-surface'}`}><div className="flex items-center justify-between"><p className="font-semibold">Version {version.versionNumber || version.id}</p>{selected.includes(version.id) ? <Badge tone="accent">Selected</Badge> : null}</div><p className="mt-2 text-xs text-muted">{version.createdAt ? new Date(version.createdAt).toLocaleString() : ''}</p></button>)}</div>
          <div className="mt-4 flex gap-2"><Button variant="secondary" disabled={selected.length !== 2} onClick={compare}>Compare</Button>{selected.length === 1 ? <Button variant="danger" onClick={() => setRestoreId(selected[0])}>Restore this version</Button> : null}</div>
        </>
      ) : null}
      {comparison.loading ? <div className="mt-6"><Skeleton className="h-48" /></div> : null}
      {comparison.error ? <div className="mt-6"><ErrorState message={comparison.error.message} onRetry={compare} /></div> : null}
      {comparison.data ? (
        <Card className="mt-6">
          {changedFields.length ? <div className="mb-4 flex flex-wrap gap-2">{changedFields.map((field) => <Badge key={field} tone="warning">{field}</Badge>)}</div> : null}
          <div className="grid gap-4 md:grid-cols-2"><div><h2 className="font-semibold">Version A</h2><pre className="mt-3 max-h-96 overflow-auto rounded-xl bg-slate-950 p-4 text-xs text-slate-100">{JSON.stringify(comparison.data.a || comparison.data.before || {}, null, 2)}</pre></div><div><h2 className="font-semibold">Version B</h2><pre className="mt-3 max-h-96 overflow-auto rounded-xl bg-slate-950 p-4 text-xs text-slate-100">{JSON.stringify(comparison.data.b || comparison.data.after || {}, null, 2)}</pre></div></div>
        </Card>
      ) : null}
      <ConfirmDialog open={Boolean(restoreId)} title="Restore this version" message="This restore will save the current state first, then restore the selected version." onClose={() => setRestoreId(null)} onConfirm={restore} confirmLabel="Restore" />
    </main>
  )
}
