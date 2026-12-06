import { Link } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext.jsx'
import { Card } from '../../components/ui/UI.jsx'
import { t } from '../../i18n'
import { useEffect, useState } from 'react'
import { getMessages } from '../../services/messages.js'
import { getAnalyticsSummary } from '../../services/analytics.js'
import { getUnreadNotificationCount } from '../../services/notifications.js'
import { formatDateRangePreset } from '../../utils/analytics.js'

export default function DashboardPage() {
  const { admin } = useAuth()
  const [counts, setCounts] = useState({ pageViews: 0, newMessages: 0, totalMessages: 0, recruiters: 0, unreadNotifications: 0 })
  useEffect(() => {
    let active = true
    const loadCounts = () => Promise.all([
      getMessages({ status: 'new', limit: 1 }),
      getMessages({ limit: 1 }),
      getMessages({ type: 'recruiter', limit: 1 }),
      getUnreadNotificationCount(),
      getAnalyticsSummary(formatDateRangePreset(30).from, formatDateRangePreset(30).to),
    ]).then(([newMessages, totalMessages, recruiters, unread, analytics]) => {
      if (active) setCounts({
        newMessages: newMessages.meta?.total || 0,
        totalMessages: totalMessages.meta?.total || 0,
        recruiters: recruiters.meta?.total || 0,
        unreadNotifications: unread.data?.count ?? unread.data?.unreadCount ?? 0,
        pageViews: analytics.data?.page_view ?? analytics.data?.pageViews ?? 0,
      })
    }).catch(() => {})
    loadCounts()
    window.addEventListener('message:new', loadCounts)
    return () => {
      active = false
      window.removeEventListener('message:new', loadCounts)
    }
  }, [])
  return (
    <main>
      <h1 className="page-title">{t('admin.welcome')}, {admin?.name || t('app.name')}</h1>
      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <Card><p className="text-sm text-muted">Page views (30 days)</p><p className="mt-2 text-3xl font-bold">{counts.pageViews}</p></Card>
        <Card><p className="text-sm text-muted">New messages</p><p className="mt-2 text-3xl font-bold text-accent">{counts.newMessages}</p></Card>
        <Card><p className="text-sm text-muted">Total messages</p><p className="mt-2 text-3xl font-bold">{counts.totalMessages}</p></Card>
        <Card><p className="text-sm text-muted">Recruiter enquiries</p><p className="mt-2 text-3xl font-bold">{counts.recruiters}</p></Card>
        <Card><p className="text-sm text-muted">Unread notifications</p><p className="mt-2 text-3xl font-bold">{counts.unreadNotifications}</p></Card>
      </div>
      <div className="mt-6 grid gap-4 md:grid-cols-2">
        <Card>
          <h2 className="text-lg font-semibold">{t('admin.quickLinks')}</h2>
          <div className="mt-4 flex flex-wrap gap-3">
            <Link className="text-sm text-accent hover:underline" to="/admin/profile">{t('admin.profile')}</Link>
            <Link className="text-sm text-accent hover:underline" to="/admin/projects">{t('admin.projects')}</Link>
            <Link className="text-sm text-accent hover:underline" to="/admin/blog">{t('admin.blog')}</Link>
            <Link className="text-sm text-accent hover:underline" to="/admin/analytics">Analytics</Link>
            <Link className="text-sm text-accent hover:underline" to="/admin/activity-logs">Activity logs</Link>
            {admin?.role === 'superadmin' ? <Link className="text-sm text-accent hover:underline" to="/admin/admins">{t('admin.admins')}</Link> : null}
          </div>
        </Card>
        <Card>
          <p className="text-muted">{t('admin.dashboard.body')}</p>
        </Card>
      </div>
    </main>
  )
}
