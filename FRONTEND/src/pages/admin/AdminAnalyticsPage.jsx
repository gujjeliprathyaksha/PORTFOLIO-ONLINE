import { useEffect, useMemo, useState } from 'react'
import { Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { getAnalyticsSummary, getAnalyticsTimeseries } from '../../services/analytics.js'
import { normaliseError } from '../../services/http.js'
import { Button, Card, EmptyState, ErrorState, Input, Select, Skeleton } from '../../components/ui/UI.jsx'
import { formatDateRangePreset } from '../../utils/analytics.js'

export default function AdminAnalyticsPage() {
  const initial = formatDateRangePreset(30)
  const [preset, setPreset] = useState('30')
  const [from, setFrom] = useState(initial.from)
  const [to, setTo] = useState(initial.to)
  const [metric, setMetric] = useState('page_view')
  const [interval, setInterval] = useState('day')
  const [state, setState] = useState({ loading: true, summary: null, series: [], error: null })

  const load = async () => {
    setState((current) => ({ ...current, loading: true, error: null }))
    try {
      const [summary, series] = await Promise.all([
        getAnalyticsSummary(from, to),
        getAnalyticsTimeseries(from, to, metric, interval),
      ])
      setState({ loading: false, summary: summary.data, series: series.data || [], error: null })
    } catch (error) {
      setState({ loading: false, summary: null, series: [], error: normaliseError(error) })
    }
  }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { load() }, [])

  const applyPreset = (value) => {
    setPreset(value)
    if (value !== 'custom') {
      const range = formatDateRangePreset(Number(value))
      setFrom(range.from)
      setTo(range.to)
    }
  }

  const summaryItems = useMemo(() => {
    const summary = state.summary
    if (!summary) return []
    if (Array.isArray(summary)) return summary
    return Object.entries(summary)
      .filter(([, value]) => typeof value === 'number' || Array.isArray(value) && typeof value[0] === 'number')
      .map(([key, value]) => ({ type: key, count: typeof value === 'number' ? value : value.length }))
  }, [state.summary])
  const topProjects = state.summary?.topProjects || state.summary?.projects || []
  const topBlogs = state.summary?.topBlogs || state.summary?.blogs || []

  return (
    <main>
      <h1 className="page-title">Analytics</h1>
      <p className="mt-2 text-sm text-muted">Figures are page-load counts, not unique people.</p>
      <Card className="mt-6 grid gap-3 md:grid-cols-[180px_180px_180px_180px_auto]">
        <Select label="Preset" value={preset} onChange={(event) => applyPreset(event.target.value)}><option value="7">7 days</option><option value="30">30 days</option><option value="90">90 days</option><option value="custom">Custom</option></Select>
        <Input label="From" type="date" value={from} onChange={(event) => { setPreset('custom'); setFrom(event.target.value) }} />
        <Input label="To" type="date" value={to} onChange={(event) => { setPreset('custom'); setTo(event.target.value) }} />
        <Select label="Metric" value={metric} onChange={(event) => setMetric(event.target.value)}><option value="page_view">Page views</option><option value="project_view">Project views</option><option value="blog_view">Blog views</option><option value="resume_download">Resume downloads</option><option value="github_click">GitHub clicks</option><option value="linkedin_click">LinkedIn clicks</option></Select>
        <div><Select label="Interval" value={interval} onChange={(event) => setInterval(event.target.value)}><option value="day">Day</option><option value="month">Month</option></Select><Button className="mt-3 w-full" onClick={load}>Apply</Button></div>
      </Card>
      {state.loading ? <div className="mt-6 grid gap-4 md:grid-cols-3"><Skeleton className="h-28" /><Skeleton className="h-28" /><Skeleton className="h-28" /></div> : null}
      {state.error ? <div className="mt-6"><ErrorState message={state.error.message} onRetry={load} /></div> : null}
      {!state.loading && !state.error && !state.summary ? <div className="mt-6"><EmptyState title="No data for this period yet" /></div> : null}
      {!state.loading && state.summary ? (
        <>
          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">{summaryItems.map((item) => <Card key={item.type}><p className="text-sm text-muted">{item.type}</p><p className="mt-2 text-3xl font-bold">{item.count ?? item.value ?? 0}</p></Card>)}</div>
          <Card className="mt-6">
            <h2 className="text-lg font-semibold">Timeseries</h2>
            {state.series.length === 0 ? <p className="mt-6 text-sm text-muted">No data for this period yet</p> : (
              <div className="mt-4 h-72"><ResponsiveContainer width="100%" height="100%"><LineChart data={state.series}><XAxis dataKey="date" /><YAxis allowDecimals={false} /><Tooltip /><Line type="monotone" dataKey="count" stroke="#818cf8" strokeWidth={3} dot={false} /></LineChart></ResponsiveContainer></div>
            )}
          </Card>
          <div className="mt-6 grid gap-4 md:grid-cols-2"><Card><h2 className="font-semibold">Top projects</h2>{topProjects.length ? <div className="mt-4 space-y-2">{topProjects.map((item, index) => <p key={index} className="text-sm">{item.slug || item.name || item.target}: {item.count || item.value || 0}</p>)}</div> : <p className="mt-4 text-sm text-muted">No data for this period yet</p>}</Card><Card><h2 className="font-semibold">Top blog posts</h2>{topBlogs.length ? <div className="mt-4 space-y-2">{topBlogs.map((item, index) => <p key={index} className="text-sm">{item.slug || item.name || item.target}: {item.count || item.value || 0}</p>)}</div> : <p className="mt-4 text-sm text-muted">No data for this period yet</p>}</Card></div>
        </>
      ) : null}
    </main>
  )
}
