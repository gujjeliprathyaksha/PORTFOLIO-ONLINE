import { useEffect, useMemo, useRef, useState } from 'react'
import { Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { getAnalyticsSummary, getAnalyticsTimeseries } from '../../services/analytics.js'
import { normaliseError } from '../../services/http.js'
import { Button, Card, EmptyState, ErrorState, Input, Select, Skeleton } from '../../components/ui/UI.jsx'
import { formatDateRangePreset } from '../../utils/analytics.js'

const metricLabels = {
  page_view: 'Page views',
  project_view: 'Project views',
  blog_view: 'Blog views',
  resume_download: 'Resume downloads',
  github_click: 'GitHub clicks',
  linkedin_click: 'LinkedIn clicks',
  social_click: 'Social link clicks',
  section_view: 'Section views',
}

function isRecord(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

function getSummaryItems(summary) {
  if (Array.isArray(summary)) {
    return summary
      .filter((item) => isRecord(item) && typeof (item.count ?? item.value) === 'number')
      .map((item) => ({
        type: item.type || item.metric || item.key,
        count: item.count ?? item.value,
      }))
      .filter((item) => typeof item.type === 'string')
  }

  if (!isRecord(summary)) return []
  return Object.entries(summary)
    .filter(([, value]) => typeof value === 'number')
    .map(([type, count]) => ({ type, count }))
}

function getRankedItems(value) {
  if (!Array.isArray(value)) return []
  return value.filter((item) => isRecord(item)
    && typeof (item.slug || item.name || item.target) === 'string'
    && typeof (item.count ?? item.value) === 'number')
}

function formatMetric(type) {
  return metricLabels[type] || type.replaceAll('_', ' ')
}

function formatChartDate(value) {
  if (typeof value !== 'string' || !value) return 'Unknown date'
  const date = new Date(`${value}T00:00:00`)
  return Number.isNaN(date.getTime()) ? value : date.toLocaleDateString()
}

export default function AdminAnalyticsPage() {
  const initial = formatDateRangePreset(30)
  const [preset, setPreset] = useState('30')
  const [from, setFrom] = useState(initial.from)
  const [to, setTo] = useState(initial.to)
  const [metric, setMetric] = useState('page_view')
  const [interval, setInterval] = useState('day')
  const [rangeError, setRangeError] = useState('')
  const [state, setState] = useState({ loading: true, summary: null, series: [], error: null })
  const requestId = useRef(0)

  const load = async (range = { from, to, metric, interval }) => {
    if (!range.from || !range.to || range.from > range.to) {
      setRangeError('Choose a valid date range. The start date must be on or before the end date.')
      return
    }

    setRangeError('')
    const currentRequestId = ++requestId.current
    setState((current) => ({ ...current, loading: true, error: null }))
    try {
      const [summary, series] = await Promise.all([
        getAnalyticsSummary(range.from, range.to),
        getAnalyticsTimeseries(range.from, range.to, range.metric, range.interval),
      ])
      if (currentRequestId !== requestId.current) return
      setState({
        loading: false,
        summary: summary.data,
        series: Array.isArray(series.data) ? series.data.filter((point) => isRecord(point)
          && typeof point.date === 'string'
          && typeof point.count === 'number') : [],
        error: null,
      })
    } catch (error) {
      if (currentRequestId !== requestId.current) return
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

  const summaryItems = useMemo(() => getSummaryItems(state.summary), [state.summary])
  const topProjects = getRankedItems(state.summary?.topProjects || state.summary?.projects)
  const topBlogs = getRankedItems(state.summary?.topBlogs || state.summary?.blogs)
  const hasSummaryData = summaryItems.length > 0 || topProjects.length > 0 || topBlogs.length > 0
  const hasAnalyticsData = hasSummaryData || state.series.length > 0

  return (
    <main>
      <h1 className="page-title">Analytics</h1>
      <p className="mt-2 text-sm text-muted">Counts are aggregate events, not unique people. Page views are not a distinct portfolio-only metric.</p>
      <Card className="mt-6">
        <form
          className="grid gap-3 md:grid-cols-[180px_180px_180px_180px_auto]"
          onSubmit={(event) => {
            event.preventDefault()
            load()
          }}
        >
          <Select label="Preset" value={preset} onChange={(event) => applyPreset(event.target.value)}>
            <option value="7">7 days</option>
            <option value="30">30 days</option>
            <option value="90">90 days</option>
            <option value="custom">Custom</option>
          </Select>
          <Input label="From" type="date" value={from} onChange={(event) => { setRangeError(''); setPreset('custom'); setFrom(event.target.value) }} />
          <Input label="To" type="date" value={to} onChange={(event) => { setRangeError(''); setPreset('custom'); setTo(event.target.value) }} />
          <Select label="Metric" value={metric} onChange={(event) => setMetric(event.target.value)}>
            {Object.entries(metricLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </Select>
          <div>
            <Select label="Interval" value={interval} onChange={(event) => setInterval(event.target.value)}>
              <option value="day">Day</option>
              <option value="month">Month</option>
            </Select>
            <Button className="mt-3 w-full" type="submit" loading={state.loading}>Apply</Button>
          </div>
        </form>
        {rangeError ? <p className="mt-3 text-sm text-danger" role="alert">{rangeError}</p> : null}
      </Card>
      <p className="mt-4 text-sm text-muted">Referral summaries are not exposed by the documented analytics API and are not displayed.</p>
      {state.loading ? <div className="mt-6 grid gap-4 md:grid-cols-3"><Skeleton className="h-28" /><Skeleton className="h-28" /><Skeleton className="h-28" /></div> : null}
      {state.error ? <div className="mt-6"><ErrorState message={state.error.message} onRetry={() => load()} /></div> : null}
      {!state.loading && !state.error && !hasAnalyticsData ? <div className="mt-6"><EmptyState title="No analytics data for this period yet" /></div> : null}
      {!state.loading && !state.error && hasAnalyticsData ? (
        <>
          {summaryItems.length > 0 ? (
            <section className="mt-6" aria-label="Analytics summary">
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {summaryItems.map((item) => (
                  <Card key={item.type}>
                    <p className="text-sm capitalize text-muted">{formatMetric(item.type)}</p>
                    <p className="mt-2 text-3xl font-bold">{item.count}</p>
                  </Card>
                ))}
              </div>
            </section>
          ) : null}
          <Card className="mt-6">
            <h2 className="text-lg font-semibold">{formatMetric(metric)} over time</h2>
            {state.series.length === 0 ? <p className="mt-6 text-sm text-muted" role="status">No time-series data for this metric and period.</p> : (
              <>
                <div className="mt-4 h-72" role="group" aria-label={`${formatMetric(metric)} chart`}>
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={state.series} accessibilityLayer>
                      <XAxis dataKey="date" />
                      <YAxis allowDecimals={false} />
                      <Tooltip />
                      <Line type="monotone" dataKey="count" name={formatMetric(metric)} stroke="rgb(var(--accent))" strokeWidth={3} dot={false} />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
                <details className="mt-4">
                  <summary className="min-h-11 cursor-pointer py-3 text-sm font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent">View chart data as a table</summary>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm">
                      <caption className="sr-only">{formatMetric(metric)} data for the selected date range</caption>
                      <thead><tr><th scope="col" className="p-2">Date</th><th scope="col" className="p-2">{formatMetric(metric)}</th></tr></thead>
                      <tbody>
                        {state.series.map((point) => (
                          <tr key={`${point.date}-${point.count}`} className="border-t border-border">
                            <th scope="row" className="p-2 font-normal">{formatChartDate(point.date)}</th>
                            <td className="p-2">{point.count}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </details>
              </>
            )}
          </Card>
          <div className="mt-6 grid gap-4 md:grid-cols-2">
            <Card>
              <h2 className="font-semibold">Top projects</h2>
              {topProjects.length ? (
                <ol className="mt-4 space-y-2">
                  {topProjects.map((item) => <li key={item.slug || item.name || item.target} className="flex justify-between gap-4 text-sm"><span>{item.slug || item.name || item.target}</span><span>{item.count ?? item.value}</span></li>)}
                </ol>
              ) : <p className="mt-4 text-sm text-muted">No project summary data for this period.</p>}
            </Card>
            <Card>
              <h2 className="font-semibold">Top blog posts</h2>
              {topBlogs.length ? (
                <ol className="mt-4 space-y-2">
                  {topBlogs.map((item) => <li key={item.slug || item.name || item.target} className="flex justify-between gap-4 text-sm"><span>{item.slug || item.name || item.target}</span><span>{item.count ?? item.value}</span></li>)}
                </ol>
              ) : <p className="mt-4 text-sm text-muted">No blog summary data for this period.</p>}
            </Card>
          </div>
        </>
      ) : null}
    </main>
  )
}
