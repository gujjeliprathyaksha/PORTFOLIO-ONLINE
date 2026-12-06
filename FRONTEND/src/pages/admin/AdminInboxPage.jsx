import { useEffect, useState } from 'react'
import toast from 'react-hot-toast'
import { deleteMessage, getMessage, getMessages, replyToMessage, setMessageStatus } from '../../services/messages.js'
import { normaliseError } from '../../services/http.js'
import { Badge, Button, Card, ConfirmDialog, EmptyState, ErrorState, Input, Pagination, Select, Skeleton, Textarea } from '../../components/ui/UI.jsx'
import { t } from '../../i18n'

export default function AdminInboxPage() {
  const [filters, setFilters] = useState({ type: '', status: '', search: '', page: 1 })
  const [list, setList] = useState({ loading: true, data: [], meta: null, error: null })
  const [detail, setDetail] = useState({ loading: false, data: null, error: null })
  const [reply, setReply] = useState('')
  const [replyError, setReplyError] = useState('')
  const [replying, setReplying] = useState(false)
  const [pendingDelete, setPendingDelete] = useState(null)

  const load = async () => {
    setList((current) => ({ ...current, loading: true, error: null }))
    try {
      const result = await getMessages({ ...filters, limit: 10 })
      setList({ loading: false, data: result.data || [], meta: result.meta, error: null })
    } catch (error) {
      setList({ loading: false, data: [], meta: null, error: normaliseError(error) })
    }
  }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { load() }, [filters.type, filters.status, filters.search, filters.page])

  const setFilter = (key, value) => setFilters((current) => ({ ...current, [key]: value, page: key === 'page' ? value : 1 }))

  const openMessage = async (message) => {
    setDetail({ loading: true, data: null, error: null })
    try {
      const result = await getMessage(message.id)
      setDetail({ loading: false, data: result.data, error: null })
      setReply('')
      setReplyError('')
    } catch (error) {
      setDetail({ loading: false, data: null, error: normaliseError(error) })
    }
  }

  const changeStatus = async (status) => {
    if (!detail.data) return
    try {
      const result = await setMessageStatus(detail.data.id, status)
      setDetail((current) => ({ ...current, data: result.data }))
      toast.success(t('common.save'))
      await load()
    } catch (error) {
      toast.error(normaliseError(error).message)
    }
  }

  const sendReply = async () => {
    if (!detail.data || !reply.trim()) return
    setReplying(true)
    setReplyError('')
    try {
      const result = await replyToMessage(detail.data.id, reply)
      setDetail((current) => ({ ...current, data: result.data }))
      setReply('')
      toast.success(t('common.save'))
    } catch (error) {
      const normalized = normaliseError(error)
      setReplyError(normalized.message)
    } finally {
      setReplying(false)
    }
  }

  const remove = async () => {
    try {
      await deleteMessage(pendingDelete.id)
      toast.success(t('common.delete'))
      setPendingDelete(null)
      setDetail({ loading: false, data: null, error: null })
      await load()
    } catch (error) {
      toast.error(normaliseError(error).message)
      setPendingDelete(null)
    }
  }

  return (
    <main>
      <h1 className="page-title">Inbox</h1>
      <Card className="mt-6 grid gap-3 md:grid-cols-[1fr_180px_180px]">
        <Input label="Search" value={filters.search} onChange={(event) => setFilter('search', event.target.value)} />
        <Select label="Type" value={filters.type} onChange={(event) => setFilter('type', event.target.value)}><option value="">All</option><option value="contact">General</option><option value="recruiter">Recruiter</option><option value="collaboration">Collaboration</option></Select>
        <Select label="Status" value={filters.status} onChange={(event) => setFilter('status', event.target.value)}><option value="">All</option><option value="new">New</option><option value="read">Read</option><option value="replied">Replied</option><option value="archived">Archived</option></Select>
      </Card>
      <div className="mt-6 grid gap-5 lg:grid-cols-[380px_1fr]">
        <div>
          {list.loading ? <Skeleton className="h-64" /> : null}
          {list.error ? <ErrorState message={list.error.message} onRetry={load} /> : null}
          {!list.loading && !list.error && list.data.length === 0 ? <EmptyState /> : null}
          {list.data.map((message) => (
            <button key={message.id} type="button" onClick={() => openMessage(message)} className={`mb-3 w-full rounded-2xl border p-4 text-left ${message.status === 'new' ? 'border-accent/50 bg-accent/5' : 'border-border bg-surface'}`}>
              <div className="flex items-start justify-between gap-3"><div><p className="font-semibold">{message.name}</p><p className="mt-1 text-sm text-muted">{message.subject}</p></div>{message.status === 'new' ? <Badge tone="accent">New</Badge> : <Badge tone="neutral">{message.status}</Badge>}</div>
              <p className="mt-3 line-clamp-2 text-sm text-muted">{message.message}</p>
            </button>
          ))}
          {list.meta ? <div className="mt-4"><Pagination page={list.meta.page} totalPages={list.meta.totalPages} onPageChange={(page) => setFilter('page', page)} /></div> : null}
        </div>
        <div>
          {detail.loading ? <Skeleton className="h-96" /> : null}
          {detail.error ? <ErrorState message={detail.error.message} /> : null}
          {!detail.loading && !detail.data ? <Card className="grid min-h-96 place-items-center text-center text-muted">Select a message</Card> : null}
          {detail.data ? (
            <Card>
              <div className="flex flex-wrap items-start justify-between gap-3"><div><Badge tone="neutral">{detail.data.type}</Badge><h2 className="mt-3 text-2xl font-bold">{detail.data.subject}</h2><p className="mt-2 text-sm text-muted">{detail.data.name} · {detail.data.email}</p>{detail.data.company ? <p className="mt-1 text-sm text-muted">{detail.data.company}</p> : null}</div><Badge tone={detail.data.status === 'new' ? 'accent' : 'neutral'}>{detail.data.status}</Badge></div>
              <p className="mt-6 whitespace-pre-wrap leading-7">{detail.data.message}</p>
              <div className="mt-6 flex flex-wrap gap-2"><Button variant="secondary" onClick={() => changeStatus('read')}>Mark read</Button><Button variant="secondary" onClick={() => changeStatus('archived')}>Archive</Button><Button variant="secondary" onClick={() => changeStatus('new')}>Mark new</Button><Button variant="danger" onClick={() => setPendingDelete(detail.data)}>Delete</Button></div>
              {detail.data.replies?.length ? <div className="mt-6 space-y-3 border-t border-border pt-5">{detail.data.replies.map((item, index) => <div key={index} className="rounded-xl border border-border p-3"><p className="whitespace-pre-wrap text-sm">{item.message}</p>{item.createdAt ? <p className="mt-2 text-xs text-muted">{new Date(item.createdAt).toLocaleString()}</p> : null}</div>)}</div> : null}
              <div className="mt-6 border-t border-border pt-5"><Textarea label="Reply" value={reply} onChange={(event) => setReply(event.target.value)} /><p className="mt-1 text-right text-xs text-muted">{reply.length}</p>{replyError ? <p role="alert" className="mt-2 text-sm text-red-500">{replyError}</p> : null}<Button className="mt-3" loading={replying} disabled={!reply.trim()} onClick={sendReply}>Send reply</Button></div>
            </Card>
          ) : null}
        </div>
      </div>
      <ConfirmDialog open={Boolean(pendingDelete)} title="Delete message" message="Delete this message? This cannot be undone." onClose={() => setPendingDelete(null)} onConfirm={remove} />
    </main>
  )
}
