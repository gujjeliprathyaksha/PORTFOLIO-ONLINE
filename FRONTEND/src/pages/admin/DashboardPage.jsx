import { useCallback, useEffect, useRef, useState } from 'react'
import { ArrowUpRight, CheckCircle2, Circle, Download, Eye, FileText, FolderKanban, Sparkles, UserRound, BriefcaseBusiness } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { useAuth } from '../../context/AuthContext.jsx'
import { Badge, Button, Card, EmptyState, Skeleton } from '../../components/ui/UI.jsx'
import { t } from '../../i18n'
import { getActivityLogs } from '../../services/activityLogs.js'
import { getAnalyticsSummary, getAnalyticsTimeseries } from '../../services/analytics.js'
import { getNotifications } from '../../services/notifications.js'
import { getAdminProjects, getProjects } from '../../services/projects.js'
import { getAdminProfile } from '../../services/profile.js'
import { normaliseError } from '../../services/http.js'
import { formatDateRangePreset } from '../../utils/analytics.js'

const resourceKeys = ['profile', 'projects', 'portfolio', 'analytics', 'analyticsSeries', 'activity', 'notifications']

const initialResources = Object.fromEntries(resourceKeys.map((key) => [
  key,
  { data: null, meta: null, loading: true, error: null },
]))

const dashboardRequests = {
  profile: () => getAdminProfile(),
  projects: () => getAdminProjects({ page: 1, limit: 5 }),
  portfolio: () => getProjects({ page: 1, limit: 5 }),
  analytics: () => {
    const range = formatDateRangePreset(30)
    return getAnalyticsSummary(range.from, range.to)
  },
  analyticsSeries: () => {
    const range = formatDateRangePreset(30)
    return getAnalyticsTimeseries(range.from, range.to, 'page_view', 'day')
  },
  activity: () => getActivityLogs({ page: 1, limit: 5 }),
  notifications: () => getNotifications({ page: 1, limit: 5 }),
}

const isMockMode = import.meta.env.VITE_USE_MOCK === 'true'

function localizedText(value) {
  if (typeof value === 'string') return value.trim()
  if (value && typeof value === 'object') {
    const text = value.en || Object.values(value).find((item) => typeof item === 'string' && item.trim())
    return typeof text === 'string' ? text.trim() : ''
  }
  return ''
}

function asList(value) {
  return Array.isArray(value) ? value : []
}

function formatNumber(value) {
  return new Intl.NumberFormat().format(value)
}

function getAnalyticsMetrics(summary) {
  if (Array.isArray(summary)) {
    return summary
      .filter((item) => item && typeof item === 'object' && !Array.isArray(item)
        && typeof (item.count ?? item.value) === 'number')
      .map((item) => ({
        type: item.type || item.metric || item.key,
        count: item.count ?? item.value,
      }))
      .filter((item) => typeof item.type === 'string')
  }
  if (!summary || typeof summary !== 'object') return []
  return Object.entries(summary)
    .filter(([, value]) => typeof value === 'number' && Number.isFinite(value))
    .map(([type, count]) => ({ type, count }))
}

function formatAnalyticsMetric(type) {
  const labels = {
    page_view: 'Page views',
    project_view: 'Project views',
    resume_download: 'Resume downloads',
  }
  return labels[type] || type.replaceAll('_', ' ')
}

function formatDate(value) {
  if (!value) return ''
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return ''
  return new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' }).format(date)
}

function ResourcePanel({ id, title, to, actionLabel, resource, onRetry, empty, emptyTitle, emptyDescription, children }) {
  let content
  if (resource.loading) {
    content = (
      <div className="space-y-3 py-2" role="status" aria-label={`Loading ${title}`}>
        <Skeleton className="h-5 w-2/3" />
        <Skeleton className="h-5 w-5/6" />
        <Skeleton className="h-5 w-1/2" />
      </div>
    )
  } else if (resource.error) {
    const forbidden = resource.error.status === 403
    content = (
      <div className="rounded-control border border-danger/30 bg-danger/5 p-4" role="alert">
        <p className="font-medium">{forbidden ? 'You do not have permission to view this information.' : 'This information could not be loaded.'}</p>
        {!forbidden ? <p className="mt-1 text-sm text-muted">{resource.error.message}</p> : null}
        <Button className="mt-3" variant="secondary" onClick={onRetry}>Retry</Button>
      </div>
    )
  } else if (empty) {
    content = <EmptyState title={emptyTitle} description={emptyDescription} />
  } else {
    content = children
  }

  return (
    <section aria-labelledby={id}>
      <Card className="h-full transition duration-200 hover:-translate-y-0.5 hover:border-accent/35 motion-reduce:transform-none motion-reduce:transition-none">
        <div className="mb-4 flex items-start justify-between gap-3">
          <h2 id={id} className="text-lg font-semibold">{title}</h2>
          {to ? (
            <Link
              className="inline-flex shrink-0 items-center gap-1 rounded-control text-sm font-medium text-accent hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
              to={to}
            >
              {actionLabel || 'View all'} <ArrowUpRight size={15} aria-hidden="true" />
            </Link>
          ) : null}
        </div>
        {content}
      </Card>
    </section>
  )
}

function MetricCard({ label, value, description, icon: Icon, resource }) {
  const unavailable = resource.error || value === null || value === undefined
  return (
    <Card className="relative overflow-hidden transition duration-200 hover:-translate-y-0.5 hover:border-accent/35 motion-reduce:transform-none motion-reduce:transition-none">
      <div className="absolute -right-7 -top-8 h-24 w-24 rounded-full bg-accent/10 blur-2xl" aria-hidden="true" />
      <div className="relative flex items-start justify-between gap-3">
        <div>
          <p className="text-sm font-medium text-muted">{label}</p>
          {resource.loading ? <Skeleton className="mt-3 h-8 w-24" label={`Loading ${label}`} /> : (
            <p className="mt-2 text-3xl font-bold tracking-tight">{unavailable ? '—' : value}</p>
          )}
        </div>
        <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl border border-accent/20 bg-accent/10 text-accent">
          <Icon size={20} aria-hidden="true" />
        </span>
      </div>
      <p className="relative mt-3 text-xs text-muted">
        {resource.loading ? 'Loading from the API' : resource.error ? 'Unavailable from the API' : unavailable ? 'Not returned by the API' : description}
      </p>
    </Card>
  )
}

function Shortcut({ to, icon: Icon, title, description }) {
  return (
    <Link
      to={to}
      className="group flex min-h-24 items-start gap-3 rounded-control border border-border bg-surface p-4 transition-colors hover:border-accent/50 hover:bg-accent/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent motion-reduce:transition-none"
    >
      <span className="grid h-10 w-10 shrink-0 place-items-center rounded-control bg-accent/10 text-accent">
        <Icon size={19} aria-hidden="true" />
      </span>
      <span>
        <span className="block font-semibold text-text">{title}</span>
        <span className="mt-1 block text-sm text-muted">{description}</span>
      </span>
    </Link>
  )
}

export default function DashboardPage() {
  const { admin } = useAuth()
  const [resources, setResources] = useState(initialResources)
  const mounted = useRef(true)

  useEffect(() => {
    mounted.current = true
    return () => {
      mounted.current = false
    }
  }, [])

  const loadResource = useCallback(async (key) => {
    setResources((current) => ({
      ...current,
      [key]: { ...current[key], loading: true, error: null },
    }))
    try {
      const result = await dashboardRequests[key]()
      if (mounted.current) {
        setResources((current) => ({
          ...current,
          [key]: { data: result.data, meta: result.meta, loading: false, error: null },
        }))
      }
    } catch (requestError) {
      if (mounted.current) {
        setResources((current) => ({
          ...current,
          [key]: { ...current[key], loading: false, error: normaliseError(requestError) },
        }))
      }
    }
  }, [])

  useEffect(() => {
    resourceKeys.forEach((key) => { void loadResource(key) })
  }, [loadResource])

  const profile = resources.profile.data
  const profileChecklist = [
    ['Name', profile?.fullName],
    ['Headline', localizedText(profile?.headline)],
    ['Summary', localizedText(profile?.summary)],
    ['Location', profile?.location],
    ['Email', profile?.email],
  ]
  const completedProfileFields = profileChecklist.filter(([, value]) => typeof value === 'string' && value.trim()).length
  const projectItems = asList(resources.projects.data)
  const publicProjects = asList(resources.portfolio.data)
  const activityItems = asList(resources.activity.data)
  const notificationItems = asList(resources.notifications.data)
  const analyticsSeries = asList(resources.analyticsSeries.data).filter((point) => (
    point && typeof point.date === 'string' && typeof point.count === 'number' && Number.isFinite(point.count)
  ))
  const analyticsMetrics = getAnalyticsMetrics(resources.analytics.data)
  const analyticsValue = (type) => {
    const metric = analyticsMetrics.find((item) => item.type === type)
    return metric ? formatNumber(metric.count) : null
  }
  const dashboardMetrics = [
    {
      label: 'Profile essentials',
      value: profile ? `${completedProfileFields}/${profileChecklist.length}` : null,
      description: 'profile fields completed',
      icon: UserRound,
      resource: resources.profile,
    },
    {
      label: 'Managed projects',
      value: resources.projects.data !== null
        ? formatNumber(resources.projects.meta?.total ?? projectItems.length)
        : null,
      description: 'project records',
      icon: FolderKanban,
      resource: resources.projects,
    },
    {
      label: 'Page views',
      value: analyticsValue('page_view'),
      description: 'aggregate events · last 30 days',
      icon: Eye,
      resource: resources.analytics,
    },
    {
      label: 'Project views',
      value: analyticsValue('project_view'),
      description: 'aggregate events · last 30 days',
      icon: FolderKanban,
      resource: resources.analytics,
    },
    {
      label: 'Resume downloads',
      value: analyticsValue('resume_download'),
      description: 'where returned · last 30 days',
      icon: Download,
      resource: resources.analytics,
    },
  ]

  return (
    <main>
      <section className="relative isolate overflow-hidden rounded-[1.75rem] border border-accent/20 bg-gradient-to-br from-surface via-surface to-accent/5 p-5 shadow-panel sm:p-8" aria-labelledby="dashboard-title">
        <div className="absolute -right-12 -top-16 h-56 w-56 rounded-full bg-accent/10 blur-3xl" aria-hidden="true" />
        <div className="relative flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="eyebrow">{t('admin.welcome')}</p>
            <h1 id="dashboard-title" className="page-title mt-2">Good to see you, {admin?.name || 'there'}</h1>
            <p className="mt-2 max-w-2xl text-sm text-muted">A live overview of profile completeness, projects, and activity returned by your portfolio APIs.</p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link to="/admin/portfolio-builder" className="inline-flex min-h-11 items-center justify-center gap-2 rounded-control border border-border bg-surface px-4 py-2 text-sm font-semibold text-text transition hover:border-accent/50 hover:text-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent">
              Portfolio builder <ArrowUpRight size={16} aria-hidden="true" />
            </Link>
            <Link to="/portfolio" className="inline-flex min-h-11 items-center justify-center gap-2 rounded-control bg-accent px-4 py-2 text-sm font-semibold text-white transition hover:-translate-y-0.5 hover:brightness-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent motion-reduce:transform-none">
              View public portfolio <ArrowUpRight size={16} aria-hidden="true" />
            </Link>
          </div>
        </div>
      </section>

      {isMockMode ? (
        <p className="mt-5 rounded-control border border-warning/30 bg-warning/5 px-4 py-3 text-sm text-text" role="status">
          Development sample data — values on this page come from the local mock API.
        </p>
      ) : null}

      <section className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-5" aria-label="Workspace metrics">
        {dashboardMetrics.map((metric) => <MetricCard key={metric.label} {...metric} />)}
      </section>

      <div className="mt-6 grid gap-4 xl:grid-cols-2">
        <ResourcePanel
          id="profile-checklist-title"
          title="Profile details"
          to="/admin/profile"
          actionLabel="Edit profile"
          resource={resources.profile}
          onRetry={() => loadResource('profile')}
          empty={!profile || typeof profile !== 'object'}
          emptyTitle="Profile data is not available"
          emptyDescription="Retry the profile request or open the profile editor."
        >
          <p className="mb-3 text-sm text-muted">{completedProfileFields} of {profileChecklist.length} profile essentials are filled in.</p>
          <ul className="grid gap-2 sm:grid-cols-2">
            {profileChecklist.map(([label, value]) => {
              const complete = typeof value === 'string' && value.trim().length > 0
              const Icon = complete ? CheckCircle2 : Circle
              return (
                <li key={label} className="flex items-center gap-2 text-sm">
                  <Icon size={17} className={complete ? 'text-success' : 'text-muted'} aria-hidden="true" />
                  <span>{label}</span>
                  <span className="sr-only">{complete ? 'provided' : 'missing'}</span>
                </li>
              )
            })}
          </ul>
        </ResourcePanel>

        <ResourcePanel
          id="portfolio-status-title"
          title="Public portfolio"
          to="/portfolio"
          actionLabel="View portfolio"
          resource={resources.portfolio}
          onRetry={() => loadResource('portfolio')}
          empty={publicProjects.length === 0}
          emptyTitle="No public projects found"
          emptyDescription="Published projects will appear here when the portfolio API returns them."
        >
          <p className="text-2xl font-bold">{formatNumber(resources.portfolio.meta?.total ?? publicProjects.length)}</p>
          <p className="text-sm text-muted">public projects</p>
          <ul className="mt-4 space-y-2">
            {publicProjects.slice(0, 3).map((project) => (
              <li key={project.id || project.slug} className="flex items-center justify-between gap-3 border-t border-border pt-3">
                <span className="truncate text-sm font-medium">{project.title || project.name || 'Untitled project'}</span>
                {project.slug ? <Badge tone="success">Published</Badge> : null}
              </li>
            ))}
          </ul>
        </ResourcePanel>

        <ResourcePanel
          id="project-summary-title"
          title="Project summary"
          to="/admin/projects"
          actionLabel="Manage projects"
          resource={resources.projects}
          onRetry={() => loadResource('projects')}
          empty={projectItems.length === 0}
          emptyTitle="No project entries yet"
          emptyDescription="Create a project to start building your public portfolio."
        >
          <p className="text-2xl font-bold">{formatNumber(resources.projects.meta?.total ?? projectItems.length)}</p>
          <p className="text-sm text-muted">project entries</p>
          <ul className="mt-4 space-y-2">
            {projectItems.slice(0, 3).map((project) => (
              <li key={project.id || project.slug} className="flex items-center justify-between gap-3 border-t border-border pt-3">
                <span className="truncate text-sm font-medium">{project.title || project.name || 'Untitled project'}</span>
                <Badge tone={project.status === 'published' && project.isVisible !== false ? 'success' : 'neutral'}>
                  {project.status || (project.isVisible === false ? 'Hidden' : 'Status not provided')}
                </Badge>
              </li>
            ))}
          </ul>
        </ResourcePanel>

        <section aria-labelledby="analytics-summary-title">
          <Card className="h-full transition duration-200 hover:border-accent/35">
            <div className="mb-4 flex items-start justify-between gap-3">
              <div>
                <h2 id="analytics-summary-title" className="text-lg font-semibold">Portfolio analytics · last 30 days</h2>
                <p className="mt-1 text-xs text-muted">Aggregate events, not unique visitors.</p>
              </div>
              <Link to="/admin/analytics" className="inline-flex min-h-10 shrink-0 items-center gap-1 rounded-control text-sm font-medium text-accent hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent">
                Analytics <ArrowUpRight size={15} aria-hidden="true" />
              </Link>
            </div>
            {resources.analytics.loading ? <div className="grid gap-3 sm:grid-cols-3"><Skeleton className="h-20" /><Skeleton className="h-20" /><Skeleton className="h-20" /></div> : null}
            {resources.analytics.error ? (
              <div className="rounded-control border border-danger/30 bg-danger/5 p-4" role="alert">
                <p className="text-sm">Analytics summary could not be loaded: {resources.analytics.error.message}</p>
                <Button className="mt-3" variant="secondary" onClick={() => loadResource('analytics')}>Retry</Button>
              </div>
            ) : null}
            {!resources.analytics.loading && !resources.analytics.error && analyticsMetrics.length === 0
              && !resources.analyticsSeries.loading && !resources.analyticsSeries.error && analyticsSeries.length === 0 ? (
              <EmptyState title="No analytics summary available" description="The API has not returned summary metrics for this period." />
            ) : null}
            {!resources.analytics.loading && !resources.analytics.error && analyticsMetrics.length > 0 ? (
              <>
                <dl className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  {analyticsMetrics.map(({ type, count }) => (
                    <div key={type} className="rounded-control border border-border/70 bg-background/70 p-3">
                      <dt className="text-sm text-muted">{formatAnalyticsMetric(type)}</dt>
                      <dd className="mt-1 text-2xl font-bold">{formatNumber(count)}</dd>
                    </div>
                  ))}
                </dl>
              </>
            ) : null}
            <div className="mt-6 border-t border-border pt-5">
              <h3 className="font-semibold">Page views over time</h3>
              {resources.analyticsSeries.loading ? <Skeleton className="mt-4 h-56" label="Loading page view chart" /> : null}
              {resources.analyticsSeries.error ? (
                <div role="alert" className="mt-4 rounded-control border border-danger/30 bg-danger/5 p-4 text-sm">
                  <p>Time-series data could not be loaded: {resources.analyticsSeries.error.message}</p>
                  <Button className="mt-3" variant="secondary" onClick={() => loadResource('analyticsSeries')}>Retry chart</Button>
                </div>
              ) : null}
              {!resources.analyticsSeries.loading && !resources.analyticsSeries.error && analyticsSeries.length === 0 ? (
                <p className="mt-4 text-sm text-muted" role="status">No page-view time-series data was returned.</p>
              ) : null}
              {!resources.analyticsSeries.loading && !resources.analyticsSeries.error && analyticsSeries.length > 0 ? (
                <>
                  <div className="mt-4 h-56" role="group" aria-label="Page views over time chart">
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart data={analyticsSeries} accessibilityLayer>
                        <XAxis dataKey="date" />
                        <YAxis allowDecimals={false} />
                        <Tooltip />
                        <Line type="monotone" dataKey="count" name="Page views" stroke="rgb(var(--accent))" strokeWidth={3} dot={false} />
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                  <details className="mt-2">
                    <summary className="min-h-11 cursor-pointer py-3 text-sm font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent">View chart data as a table</summary>
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-sm">
                        <caption className="sr-only">Page views returned for the last 30 days</caption>
                        <thead><tr><th scope="col" className="p-2">Date</th><th scope="col" className="p-2">Page views</th></tr></thead>
                        <tbody>{analyticsSeries.map((point) => <tr key={`${point.date}-${point.count}`} className="border-t border-border"><th scope="row" className="p-2 font-normal">{point.date}</th><td className="p-2">{point.count}</td></tr>)}</tbody>
                      </table>
                    </div>
                  </details>
                </>
              ) : null}
            </div>
          </Card>
        </section>

        <ResourcePanel
          id="recent-activity-title"
          title="Recent activity"
          to="/admin/activity-logs"
          actionLabel="Activity log"
          resource={resources.activity}
          onRetry={() => loadResource('activity')}
          empty={activityItems.length === 0}
          emptyTitle="No recent activity"
          emptyDescription="Activity will appear here when the API records changes."
        >
          <ul className="divide-y divide-border">
            {activityItems.slice(0, 5).map((item) => (
              <li key={item.id} className="py-3 first:pt-0 last:pb-0">
                <p className="text-sm font-medium">{item.action || 'Activity recorded'}{item.targetName ? ` · ${item.targetName}` : ''}</p>
                <p className="mt-1 text-xs text-muted">
                  {[item.actorName, formatDate(item.createdAt)].filter(Boolean).join(' · ')}
                </p>
              </li>
            ))}
          </ul>
        </ResourcePanel>

        <ResourcePanel
          id="notifications-title"
          title="Notifications"
          to="/admin/notifications"
          actionLabel="View all"
          resource={resources.notifications}
          onRetry={() => loadResource('notifications')}
          empty={notificationItems.length === 0}
          emptyTitle="You are all caught up"
          emptyDescription="There are no notifications to show right now."
        >
          <ul className="divide-y divide-border">
            {notificationItems.slice(0, 5).map((item) => (
              <li key={item.id} className="py-3 first:pt-0 last:pb-0">
                <p className="text-sm font-medium">{item.title || 'Notification'}</p>
                {item.body ? <p className="mt-1 text-sm text-muted">{item.body}</p> : null}
                <p className="mt-1 text-xs text-muted">{formatDate(item.createdAt)}</p>
              </li>
            ))}
          </ul>
        </ResourcePanel>
      </div>

      <section className="mt-6" aria-labelledby="workspace-shortcuts-title">
        <h2 id="workspace-shortcuts-title" className="mb-3 text-lg font-semibold">Workspace shortcuts</h2>
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <Shortcut to="/admin/projects" icon={FolderKanban} title="Projects" description="Create and update portfolio projects." />
          <Shortcut to="/admin/resume-career" icon={FileText} title="Resume & career" description="Review resume versions, career milestones, and skill progress." />
          <Shortcut to="/admin/career" icon={BriefcaseBusiness} title="Career" description="Manage career milestones." />
          <Shortcut to="/career-guidance" icon={Sparkles} title="Career guidance" description="Request AI guidance using your details." />
        </div>
      </section>

      <div className="mt-6 grid gap-4 md:grid-cols-2">
        <Card>
          <div className="flex items-center gap-2">
            <Sparkles size={18} className="text-accent" aria-hidden="true" />
            <h2 className="text-lg font-semibold">AI suggestions</h2>
          </div>
          <p className="mt-3 text-sm text-muted">
            The API supports request-based career guidance, but does not expose a dashboard suggestions feed.
          </p>
          <Link className="mt-3 inline-flex min-h-10 items-center gap-1 rounded-control text-sm font-semibold text-accent hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent" to="/career-guidance">
            Open career guidance <ArrowUpRight size={15} aria-hidden="true" />
          </Link>
        </Card>
        <Card>
          <h2 className="text-lg font-semibold">GitHub sync</h2>
          <p className="mt-3 text-sm text-muted">
            The API provides GitHub profile and repository reads, but no sync-status endpoint. Sync status is not inferred here.
          </p>
        </Card>
      </div>
    </main>
  )
}
