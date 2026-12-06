import { useEffect, useState } from 'react'
import toast from 'react-hot-toast'
import { Link } from 'react-router-dom'
import { getNotifications, markAllNotificationsRead, markNotificationRead } from '../../services/notifications.js'
import { normaliseError } from '../../services/http.js'
import { Badge, Button, Card, EmptyState, ErrorState, Pagination, Select, Skeleton } from '../../components/ui/UI.jsx'
import { useSocket } from '../../context/SocketContext.jsx'

export default function AdminNotificationsPage() {
  const { setUnreadCount, setNotifications } = useSocket()
  const [unreadOnly, setUnreadOnly] = useState(false)
  const [page, setPage] = useState(1)
  const [state, setState] = useState({ loading: true, data: [], meta: null, error: null })

  const load = async () => {
    setState((current) => ({ ...current, loading: true, error: null }))
    try {
      const result = await getNotifications({ page, limit: 10, unreadOnly })
      setState({ loading: false, data: result.data || [], meta: result.meta, error: null })
      setNotifications(result.data || [])
    } catch (error) {
      setState({ loading: false, data: [], meta: null, error: normaliseError(error) })
    }
  }

  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { load() }, [page, unreadOnly])

  const markRead = async (item) => {
    try {
      await markNotificationRead(item.id)
      setUnreadCount((count) => Math.max(0, count - (item.isRead ? 0 : 1)))
      toast.success('Notification marked as read')
      await load()
    } catch (error) {
      toast.error(normaliseError(error).message)
    }
  }

  const markAll = async () => {
    try {
      await markAllNotificationsRead()
      setUnreadCount(0)
      toast.success('All notifications marked as read')
      await load()
    } catch (error) {
      toast.error(normaliseError(error).message)
    }
  }

  return (
    <main>
      <div className="flex flex-wrap items-end justify-between gap-4"><h1 className="page-title">Notifications</h1><Button variant="secondary" onClick={markAll}>Mark all as read</Button></div>
      <Card className="mt-6">
        <Select label="Filter" value={unreadOnly ? 'unread' : 'all'} onChange={(event) => { setUnreadOnly(event.target.value === 'unread'); setPage(1) }}><option value="all">All</option><option value="unread">Unread</option></Select>
      </Card>
      {state.loading ? <div className="mt-6"><Skeleton className="h-64" /></div> : null}
      {state.error ? <div className="mt-6"><ErrorState message={state.error.message} onRetry={load} /></div> : null}
      {!state.loading && !state.error && state.data.length === 0 ? <div className="mt-6"><EmptyState /></div> : null}
      {state.data.length > 0 ? (
        <div className="mt-6 space-y-3">
          {state.data.map((item) => (
            <Card key={item.id} className={item.isRead ? '' : 'border-accent/40'}>
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>{item.link ? <Link to={item.link} className="font-semibold text-accent">{item.title}</Link> : <p className="font-semibold">{item.title}</p>}<p className="mt-2 text-sm text-muted">{item.body}</p>{item.createdAt ? <p className="mt-2 text-xs text-muted">{new Date(item.createdAt).toLocaleString()}</p> : null}</div>
                {item.isRead ? <Badge tone="neutral">Read</Badge> : <div className="flex items-center gap-2"><Badge tone="accent">Unread</Badge><Button variant="secondary" onClick={() => markRead(item)}>Mark as read</Button></div>}
              </div>
            </Card>
          ))}
          {state.meta ? <Pagination page={state.meta.page} totalPages={state.meta.totalPages} onPageChange={setPage} /> : null}
        </div>
      ) : null}
    </main>
  )
}
