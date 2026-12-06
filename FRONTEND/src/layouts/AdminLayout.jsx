import { useState } from 'react'
import {
  Activity, Award, BarChart3, Bell, Briefcase, ChevronDown, FileText, FolderKanban,
  GraduationCap, Github, Languages, LayoutDashboard, Linkedin, LogOut, Menu,
  MessageSquare, Moon, Newspaper, PanelsTopLeft, Settings, ShieldCheck, Share2,
  Sparkles, Sun, UserRound, Wrench,
} from 'lucide-react'
import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import toast from 'react-hot-toast'
import { useTheme } from '../context/ThemeContext.jsx'
import { useAuth } from '../context/AuthContext.jsx'
import { t } from '../i18n'
import { useSocket } from '../context/SocketContext.jsx'
import { useSettings } from '../context/SettingsContext.jsx'
import { Helmet } from 'react-helmet-async'
import { Button, Drawer, DropdownMenu, MenuItem, PageContainer } from '../components/ui/UI.jsx'
import { normaliseError } from '../services/http.js'
import AIChatWidget from '../components/ai/AIChatWidget.jsx'

const navigation = [
  ['/admin/dashboard', 'admin.dashboard', LayoutDashboard],
  ['/admin/profile', 'admin.digitalIdentity', UserRound],
  ['/admin/portfolio-builder', 'admin.myPortfolio', PanelsTopLeft],
  ['/admin/projects', 'admin.projects', FolderKanban],
  ['/admin/github', 'admin.githubManager', Github],
  ['/admin/linkedin', 'admin.linkedinManager', Linkedin],
  ['/admin/connected-accounts', 'admin.connectedAccounts', Share2],
  ['/admin/resume', 'admin.resume', FileText],
  ['/admin/resume-career', 'admin.resumeCareer', PanelsTopLeft],
  ['/admin/skills', 'admin.skills', Wrench],
  ['/admin/education', 'admin.education', GraduationCap],
  ['/admin/certificates', 'admin.certificates', Award],
  ['/admin/achievements', 'admin.achievements', Award],
  ['/admin/career', 'admin.career', Briefcase],
  ['/admin/experience', 'admin.experience', Briefcase],
  ['/admin/blog', 'admin.blog', Newspaper],
  ['/admin/messages', 'admin.messages', MessageSquare],
  ['/admin/notifications', 'admin.notifications', Bell],
  ['/admin/ai-tools', 'admin.aiCareerAssistant', Sparkles],
  ['/admin/ai/knowledge', 'admin.ai', Sparkles],
  ['/admin/translations', 'admin.translations', Languages],
  ['/admin/settings', 'admin.settings', Settings],
  ['/admin/security', 'admin.security', ShieldCheck],
  ['/admin/analytics', 'admin.analytics', BarChart3],
  ['/admin/activity-logs', 'admin.activityLogs', Activity],
  ['/admin/super-admin', 'admin.superAdmin', ShieldCheck],
]

export default function AdminLayout() {
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [loggingOut, setLoggingOut] = useState(false)
  const { theme, setTheme } = useTheme()
  const { admin, logout } = useAuth()
  const { error: settingsError, retry: retrySettings } = useSettings()
  const navigate = useNavigate()
  const { notifications, unreadCount, connected } = useSocket()

  const handleLogout = async () => {
    if (loggingOut) return
    setLoggingOut(true)
    try {
      await logout()
      toast.success(t('auth.logout'))
    } catch (error) {
      toast.error(normaliseError(error).message)
    } finally {
      setLoggingOut(false)
      navigate('/admin/login', { replace: true })
    }
  }

  const Sidebar = () => (
    <div className="flex h-full flex-col">
      <NavLink to="/admin/dashboard" className="mb-6 rounded-control px-3 py-2 text-lg font-bold text-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent">{t('app.name')}</NavLink>
      <nav className="flex-1 space-y-1 overflow-y-auto" aria-label={t('admin.title')}>
        {navigation.filter(([path]) => path !== '/admin/super-admin' || admin?.role === 'superadmin').map(([path, label, Icon]) => (
          <NavLink
            key={path}
            to={path}
            onClick={() => setDrawerOpen(false)}
            className={({ isActive }) => `nav-link ${isActive ? 'bg-accent text-white hover:bg-accent hover:text-white' : ''}`}
          >
            <Icon size={18} aria-hidden="true" />
            {t(label)}
          </NavLink>
        ))}
      </nav>
    </div>
  )

  return (
    <div className="min-h-screen bg-background lg:grid lg:grid-cols-[260px_1fr]">
      <Helmet><title>Admin | Portfolio Online</title><meta name="robots" content="noindex,nofollow" /></Helmet>
      <aside className="admin-sidebar sticky top-0 hidden h-screen p-4 lg:block"><Sidebar /></aside>
      <Drawer open={drawerOpen} title={t('admin.title')} id="admin-mobile-navigation" onClose={() => setDrawerOpen(false)}>
        <Sidebar />
      </Drawer>
      <div className="min-w-0">
        <header className="admin-topbar sticky top-0 z-30 flex min-h-16 items-center justify-between gap-3 px-4 py-2 sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <Button
              variant="secondary"
              className="w-11 px-0 lg:hidden"
              onClick={() => setDrawerOpen(true)}
              aria-label={t('nav.openMenu')}
              aria-expanded={drawerOpen}
              aria-controls="admin-mobile-navigation"
            ><Menu size={20} aria-hidden="true" /></Button>
            <p className="truncate text-sm font-medium text-text">{admin?.name || t('admin.title')}</p>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            {!connected ? <span role="status" className="hidden text-xs text-warning md:inline">Live updates offline</span> : null}
            <DropdownMenu
              label={t('admin.notifications')}
              trigger={(
                <span className="relative grid h-11 w-11 place-items-center rounded-control border border-border bg-surface text-text hover:bg-border/40">
                  <Bell size={18} aria-hidden="true" />
                  {unreadCount > 0 ? <span className="absolute -right-1 -top-1 grid min-h-5 min-w-5 place-items-center rounded-full bg-danger px-1 text-[10px] font-bold text-white">{unreadCount > 99 ? '99+' : unreadCount}</span> : null}
                </span>
              )}
            >
              <p role="none" className="px-3 py-2 text-sm font-semibold">{t('admin.notifications')}</p>
              <div role="none" className="max-h-80 overflow-y-auto">
                {notifications.length === 0 ? <p className="p-3 text-center text-sm text-muted">{t('common.empty')}</p> : notifications.slice(0, 5).map((item) => (
                  item.link
                    ? <MenuItem key={item.id} to={item.link} className="block whitespace-normal py-3"><span className="block font-medium">{item.title}</span><span className="mt-1 block text-xs text-muted">{item.body}</span></MenuItem>
                    : <div key={item.id} role="none" className="px-3 py-3"><p className="text-sm font-medium">{item.title}</p><p className="mt-1 text-xs text-muted">{item.body}</p></div>
                ))}
              </div>
              <MenuItem to="/admin/notifications" className="mt-1 border-t border-border text-accent">{t('admin.viewAllNotifications')}</MenuItem>
            </DropdownMenu>
            <Button
              variant="secondary"
              className="w-11 px-0"
              onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
              aria-label={t('theme.toggle')}
              aria-pressed={theme === 'dark'}
            >{theme === 'dark' ? <Sun size={18} aria-hidden="true" /> : <Moon size={18} aria-hidden="true" />}</Button>
            <DropdownMenu
              label={t('admin.accountMenu')}
              trigger={(
                <>
                  <span className="grid h-9 w-9 place-items-center rounded-full bg-accent/15 text-sm font-bold text-accent" aria-hidden="true">{admin?.name?.charAt(0) || 'A'}</span>
                  <span className="hidden max-w-36 truncate text-sm font-medium sm:inline">{admin?.name || t('admin.title')}</span>
                  <ChevronDown size={16} aria-hidden="true" />
                </>
              )}
            >
              <div role="none" className="border-b border-border px-3 py-2">
                <p className="truncate text-sm font-semibold">{admin?.name}</p>
                <p className="truncate text-xs text-muted">{admin?.email}</p>
              </div>
              <MenuItem to="/admin/profile"><UserRound size={16} aria-hidden="true" />{t('admin.profile')}</MenuItem>
              <MenuItem onClick={handleLogout} disabled={loggingOut} className="text-danger"><LogOut size={16} aria-hidden="true" />{t('auth.logout')}</MenuItem>
            </DropdownMenu>
          </div>
        </header>
        <PageContainer width="content" className="py-8 sm:py-10">
          {settingsError ? (
            <div className="mb-6 flex flex-col gap-2 rounded-card border border-warning/30 bg-warning/10 p-4 text-sm sm:flex-row sm:items-center sm:justify-between" role="alert">
              <span>Public portfolio settings could not be loaded: {settingsError}</span>
              <Button variant="secondary" onClick={retrySettings}>Retry</Button>
            </div>
          ) : null}
          <Outlet />
        </PageContainer>
      </div>
      <AIChatWidget />
    </div>
  )
}
