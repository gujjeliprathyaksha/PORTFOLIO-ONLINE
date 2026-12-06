import { useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import {
  BarChart3, Bell, Briefcase, FileText, FolderKanban, GraduationCap,
  Languages, LayoutDashboard, LogOut, Menu, Moon, Newspaper, Settings,
  ShieldCheck, Sun, Upload, UserRound, Wrench, Award, Sparkles,
  Activity, MessageSquare,
} from 'lucide-react'
import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import toast from 'react-hot-toast'
import { useTheme } from '../context/ThemeContext.jsx'
import { useAuth } from '../context/AuthContext.jsx'
import { t } from '../i18n'
import { useSocket } from '../context/SocketContext.jsx'
import { Helmet } from 'react-helmet-async'

const navigation = [
  ['/admin/dashboard', 'admin.dashboard', LayoutDashboard],
  ['/admin/profile', 'admin.profile', UserRound],
  ['/admin/skills', 'admin.skills', Wrench],
  ['/admin/projects', 'admin.projects', FolderKanban],
  ['/admin/education', 'admin.education', GraduationCap],
  ['/admin/certificates', 'admin.certificates', Award],
  ['/admin/achievements', 'admin.achievements', Award],
  ['/admin/career', 'admin.career', Briefcase],
  ['/admin/experience', 'admin.experience', Briefcase],
  ['/admin/resume', 'admin.resume', FileText],
  ['/admin/blog', 'admin.blog', Newspaper],
  ['/admin/messages', 'admin.messages', MessageSquare],
  ['/admin/notifications', 'admin.notifications', Bell],
  ['/admin/ai', 'admin.ai', Sparkles],
  ['/admin/translations', 'admin.translations', Languages],
  ['/admin/settings', 'admin.settings', Settings],
  ['/admin/analytics', 'admin.analytics', BarChart3],
  ['/admin/activity-logs', 'admin.activityLogs', Activity],
  ['/admin/admins', 'admin.admins', ShieldCheck],
  ['/admin/uploads', 'admin.fileUploads', Upload],
]

export default function AdminLayout() {
  const [drawerOpen, setDrawerOpen] = useState(false)
  const { theme, setTheme } = useTheme()
  const { admin, logout } = useAuth()
  const navigate = useNavigate()
  const [notificationOpen, setNotificationOpen] = useState(false)
  const { notifications, unreadCount, connected } = useSocket()

  const handleLogout = async () => {
    await logout()
    toast.success(t('auth.logout'))
    navigate('/admin/login', { replace: true })
  }

  const Sidebar = () => (
    <aside className="flex h-full flex-col">
      <NavLink to="/admin/dashboard" className="mb-6 px-3 text-lg font-bold">{t('app.name')}</NavLink>
      <nav className="flex-1 space-y-1 overflow-y-auto" aria-label={t('admin.title')}>
        {navigation.filter(([path]) => path !== '/admin/admins' || admin?.role === 'superadmin').map(([path, label, Icon]) => (
          <NavLink
            key={path}
            to={path}
            onClick={() => setDrawerOpen(false)}
            className={({ isActive }) => `flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition ${isActive ? 'bg-accent text-white' : 'text-muted hover:bg-border/40 hover:text-text'}`}
          >
            <Icon size={18} />
            {t(label)}
          </NavLink>
        ))}
      </nav>
    </aside>
  )

  return (
    <div className="min-h-screen bg-background lg:grid lg:grid-cols-[260px_1fr]">
      <Helmet><title>Admin | Sample Developer</title><meta name="robots" content="noindex,nofollow" /></Helmet>
      <div className="glass hidden h-screen sticky top-0 p-4 lg:block"><Sidebar /></div>
      <AnimatePresence>
        {drawerOpen ? (
          <motion.div className="fixed inset-0 z-50 bg-slate-950/70 lg:hidden" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onMouseDown={(event) => event.target === event.currentTarget && setDrawerOpen(false)}>
            <motion.div className="glass h-full w-[280px] p-4" initial={{ x: -280 }} animate={{ x: 0 }} exit={{ x: -280 }}>
              <Sidebar />
            </motion.div>
          </motion.div>
        ) : null}
      </AnimatePresence>
      <div className="min-w-0">
        <header className="glass sticky top-0 z-30 flex h-16 items-center justify-between border-x-0 border-t-0 px-4 sm:px-6">
          <button type="button" className="grid h-10 w-10 place-items-center rounded-xl border border-border lg:hidden" onClick={() => setDrawerOpen(true)} aria-label={t('admin.title')}><Menu size={20} /></button>
          <p className="ml-2 hidden text-sm font-medium sm:block">{admin?.name}</p>
          <div className="flex items-center gap-2">
            {!connected ? <span role="status" className="hidden text-xs text-amber-500 sm:inline">Live updates offline</span> : null}
            <div className="relative">
              <button type="button" className="relative grid h-10 w-10 place-items-center rounded-xl border border-border" aria-label={t('admin.notifications')} aria-expanded={notificationOpen} onClick={() => setNotificationOpen((open) => !open)}>
                <Bell size={18} />
                {unreadCount > 0 ? <span className="absolute -right-1 -top-1 grid min-h-5 min-w-5 place-items-center rounded-full bg-red-500 px-1 text-[10px] font-bold text-white">{unreadCount > 99 ? '99+' : unreadCount}</span> : null}
              </button>
              {notificationOpen ? (
                <div className="glass absolute right-0 top-12 z-50 w-[min(340px,calc(100vw-2rem))] rounded-2xl p-3">
                  <div className="flex items-center justify-between px-1"><p className="text-sm font-semibold">{t('admin.notifications')}</p><NavLink to="/admin/notifications" onClick={() => setNotificationOpen(false)} className="text-xs text-accent">View all</NavLink></div>
                  <div className="mt-2 max-h-80 overflow-y-auto">
                    {notifications.length === 0 ? <p className="p-4 text-center text-sm text-muted">No notifications</p> : notifications.slice(0, 5).map((item) => (
                      item.link
                        ? <NavLink key={item.id} to={item.link} onClick={() => setNotificationOpen(false)} className="block rounded-xl px-3 py-3 hover:bg-border/40"><p className="text-sm font-medium">{item.title}</p><p className="mt-1 line-clamp-2 text-xs text-muted">{item.body}</p></NavLink>
                        : <div key={item.id} className="rounded-xl px-3 py-3"><p className="text-sm font-medium">{item.title}</p><p className="mt-1 line-clamp-2 text-xs text-muted">{item.body}</p></div>
                    ))}
                  </div>
                </div>
              ) : null}
            </div>
            <button type="button" className="grid h-10 w-10 place-items-center rounded-xl border border-border" onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')} aria-label={t('theme.toggle')}>{theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}</button>
            <button type="button" className="inline-flex h-10 items-center gap-2 rounded-xl border border-border px-3 text-sm" onClick={handleLogout} aria-label={t('auth.logout')}><LogOut size={17} /><span className="hidden sm:inline">{t('auth.logout')}</span></button>
          </div>
        </header>
        <div className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 lg:px-8"><Outlet /></div>
      </div>
    </div>
  )
}
