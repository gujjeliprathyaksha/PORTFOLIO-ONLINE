import { useEffect, useState } from 'react'
import { CodeXml, Menu, Moon, Sun } from 'lucide-react'
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom'
import { useLanguage } from '../context/LanguageContext.jsx'
import { useTheme } from '../context/ThemeContext.jsx'
import { useSettings } from '../context/SettingsContext.jsx'
import { t } from '../i18n'
import AIChatWidget from '../components/ai/AIChatWidget.jsx'
import VoiceNavigationControl from '../components/voice/VoiceNavigationControl.jsx'
import Seo from '../components/Seo.jsx'
import { useInstallPrompt } from '../hooks/useInstallPrompt.js'
import { Drawer } from '../components/ui/UI.jsx'

const portfolioLinks = [
  ['/', 'Home'], ['/about', 'nav.about'], ['/projects', 'nav.projects'],
  ['/skills', 'nav.skills'], ['/career', 'nav.journey'], ['/education', 'nav.education'],
  ['/certificates', 'nav.certificates'], ['/achievements', 'nav.achievements'],
  ['/resume', 'nav.resume'], ['/contact', 'nav.contact'],
]
const landingLinks = [
  ['features', 'Features'], ['ai-capabilities', 'AI'], ['portfolio-preview', 'Preview'],
  ['faq', 'FAQ'], ['contact', 'Contact'],
]

export default function PublicLayout() {
  const [open, setOpen] = useState(false)
  const { lang, setLang } = useLanguage()
  const { theme, setTheme, textSize, setTextSize } = useTheme()
  const { settings, error: settingsError, retry: retrySettings } = useSettings()
  const location = useLocation()
  const { canInstall, install } = useInstallPrompt()
  const enabled = settings?.languages?.enabled || ['en']
  const isMarketing = location.pathname === '/welcome'
  const isPortfolioRoute = location.pathname === '/' || location.pathname === '/portfolio'
  const hasPageSeo = isPortfolioRoute || (
    location.pathname.startsWith('/projects/') && location.pathname !== '/projects/'
  )
  const navLinks = isMarketing ? landingLinks : portfolioLinks
  const navigationLabel = isMarketing ? 'Landing page navigation' : t('nav.portfolio')
  const drawerTitle = isMarketing ? 'Landing page menu' : t('nav.portfolio')
  const sectionTitles = {
    '/about': 'About',
    '/skills': 'Skills',
    '/career': 'Career journey',
    '/education': 'Education',
    '/certificates': 'Certificates',
    '/achievements': 'Achievements',
    '/contact': 'Contact',
  }
  const pageTitle = sectionTitles[location.pathname] || (isMarketing
    ? 'Make your work easy to explore'
    : location.pathname === '/projects'
    ? 'Project Explorer'
    : location.pathname.startsWith('/projects/')
      ? 'Project'
      : location.pathname === '/blog'
        ? 'Blog'
        : location.pathname.startsWith('/blog/')
          ? 'Blog article'
          : location.pathname === '/resume'
            ? 'Resume'
            : location.pathname === '/terminal'
              ? 'Terminal'
              : location.pathname === '/career-guidance'
                ? 'Career guidance'
                : location.pathname === '/portfolio'
                  ? 'Portfolio'
                  : settings?.siteTitle || t('app.name'))
  const pageDescription = isMarketing
    ? 'Bring your profile, projects, experience, and resume together in a thoughtful public portfolio with an admin workspace to keep it current.'
    : settings?.siteTitle
      ? `${settings.siteTitle} personal portfolio`
      : 'Explore a developer portfolio, projects, experience, and resume.'

  useEffect(() => {
    setOpen(false)
    if (!['/', '/portfolio', '/welcome'].includes(location.pathname) || !location.hash) return undefined
    const sectionId = decodeURIComponent(location.hash.slice(1))
    const frame = window.requestAnimationFrame(() => {
      document.getElementById(sectionId)?.scrollIntoView({
        behavior: window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
      })
    })
    return () => window.cancelAnimationFrame(frame)
  }, [location.pathname, location.hash])

  return (
    <div className="min-h-screen">
      {!hasPageSeo ? <Seo title={pageTitle} description={pageDescription} brand={isMarketing ? 'Portfolio Online' : undefined} /> : null}
      <a href="#main-content" className="fixed left-3 top-3 z-[100] -translate-y-20 rounded-lg bg-accent px-3 py-2 text-white focus:translate-y-0">Skip to content</a>
      <header className="glass sticky top-0 z-40 border-x-0 border-t-0">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6">
          <NavLink to="/" className="flex items-center gap-2 font-bold tracking-tight">
            <span className="grid h-9 w-9 place-items-center rounded-xl border border-accent/30 bg-accent/10 text-accent"><CodeXml size={20} aria-hidden="true" /></span>
            <span className="hidden sm:inline">{isMarketing ? 'Portfolio Online' : settings?.siteTitle || t('app.name')}</span>
          </NavLink>
          <nav className="hidden items-center gap-0 2xl:flex" aria-label={navigationLabel}>
            {navLinks.map(([path, label]) => isMarketing
              ? <a key={path} href={`#${path}`} className="rounded-lg px-2 py-2 text-xs text-muted hover:text-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent">{label}</a>
              : <NavLink key={path} to={path} end className={({ isActive }) => `rounded-lg px-2 py-2 text-xs transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent ${isActive ? 'bg-accent/10 text-accent' : 'text-muted hover:text-text'}`}>{label.startsWith('nav.') ? t(label) : label}</NavLink>)}
          </nav>
          <div className="flex items-center gap-2">
            {isMarketing ? <Link to="/admin/login" className="hidden min-h-10 items-center rounded-control px-3 text-sm font-semibold text-muted hover:text-text sm:inline-flex">Admin sign in</Link> : null}
            <Link to={isMarketing ? '/portfolio#contact' : '/contact'} className="hidden min-h-10 items-center rounded-control bg-accent px-4 text-sm font-semibold text-white transition hover:brightness-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent sm:inline-flex">Let&apos;s connect</Link>
            {canInstall ? <button type="button" onClick={install} className="h-10 items-center rounded-xl border border-border px-3 text-sm">Install app</button> : null}
            {!isMarketing ? <VoiceNavigationControl /> : null}
            <label className="sr-only" htmlFor="language-switcher">{t('language.title')}</label>
            <select id="language-switcher" value={lang} onChange={(event) => setLang(event.target.value)} className="h-10 rounded-xl border border-border bg-surface px-2 text-sm">
              {enabled.includes('en') ? <option value="en">English</option> : null}
              {enabled.includes('te') ? <option value="te">తెలుగు</option> : null}
              {enabled.includes('hi') ? <option value="hi">हिन्दी</option> : null}
            </select>
            <div className="hidden items-center rounded-xl border border-border sm:flex" aria-label={t('textsize.label')}>
              {['A-', 'A', 'A+'].map((size) => <button key={size} type="button" onClick={() => setTextSize(size)} className={`h-10 px-2 text-xs ${textSize === size ? 'text-accent' : 'text-muted'}`}>{size}</button>)}
            </div>
            <button type="button" onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')} className="grid h-11 w-11 place-items-center rounded-control border border-border bg-surface text-text hover:bg-border/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent" aria-label={t('theme.toggle')} aria-pressed={theme === 'dark'}>{theme === 'dark' ? <Sun size={18} aria-hidden="true" /> : <Moon size={18} aria-hidden="true" />}</button>
            <button type="button" onClick={() => setOpen(true)} className="grid h-11 w-11 place-items-center rounded-control border border-border bg-surface text-text hover:bg-border/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent 2xl:hidden" aria-label={t('nav.openMenu')} aria-expanded={open} aria-controls="public-mobile-navigation"><Menu size={20} aria-hidden="true" /></button>
          </div>
        </div>
      </header>
      <Drawer open={open} title={drawerTitle} id="public-mobile-navigation" onClose={() => setOpen(false)}>
        <nav className="grid gap-1" aria-label={navigationLabel}>
          {navLinks.map(([path, label]) => isMarketing
            ? <a key={path} href={`#${path}`} onClick={() => setOpen(false)} className="nav-link">{label}</a>
            : <NavLink key={path} to={path} end onClick={() => setOpen(false)} className={({ isActive }) => `nav-link ${isActive ? 'text-accent' : ''}`}>{label.startsWith('nav.') ? t(label) : label}</NavLink>)}
          {isMarketing ? (
            <>
              <Link to="/portfolio" onClick={() => setOpen(false)} className="nav-link">Explore portfolio</Link>
              <Link to="/admin/login" onClick={() => setOpen(false)} className="nav-link">Admin sign in</Link>
            </>
          ) : null}
        </nav>
      </Drawer>
      {settingsError ? (
        <div className="flex flex-col gap-2 border-b border-warning/30 bg-warning/10 px-4 py-3 text-sm text-text sm:flex-row sm:items-center sm:justify-center" role="alert">
          <span>Portfolio settings could not be loaded: {settingsError}</span>
          <button type="button" onClick={retrySettings} className="min-h-11 font-semibold text-accent underline underline-offset-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent">Retry</button>
        </div>
      ) : null}
      <div id="main-content"><Outlet /></div>
      {!isMarketing ? <AIChatWidget /> : null}
      {isMarketing ? (
        <footer className="border-t border-border px-4 py-8">
          <div className="mx-auto flex max-w-7xl flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
            <div><p className="font-semibold text-text">Portfolio Online</p><p className="mt-1 text-xs text-muted">A portfolio experience for sharing your work.</p></div>
            <nav aria-label="Footer navigation" className="flex flex-wrap gap-x-5 gap-y-2 text-sm text-muted">
              <Link to="/portfolio" className="hover:text-text">Portfolio</Link>
              <Link to="/projects" className="hover:text-text">Projects</Link>
              <Link to="/career-guidance" className="hover:text-text">Career guidance</Link>
              <Link to="/portfolio#contact" className="hover:text-text">Portfolio contact</Link>
              <Link to="/admin/login" className="hover:text-text">Admin sign in</Link>
            </nav>
          </div>
          <p className="mx-auto mt-6 max-w-7xl text-xs text-muted">© {new Date().getFullYear()} Portfolio Online</p>
        </footer>
      ) : !isPortfolioRoute ? (
        <footer className="border-t border-border px-4 py-8 text-center text-sm text-muted">© {new Date().getFullYear()} {settings?.siteTitle || t('app.name')}</footer>
      ) : null}
    </div>
  )
}
