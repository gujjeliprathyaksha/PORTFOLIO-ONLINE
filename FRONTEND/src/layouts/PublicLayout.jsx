import { useState } from 'react'
import { Menu, Moon, Sun, X } from 'lucide-react'
import { NavLink, Outlet, useLocation } from 'react-router-dom'
import { useLanguage } from '../context/LanguageContext.jsx'
import { useTheme } from '../context/ThemeContext.jsx'
import { useSettings } from '../context/SettingsContext.jsx'
import { t } from '../i18n'
import AIChatWidget from '../components/ai/AIChatWidget.jsx'
import VoiceNavigationControl from '../components/voice/VoiceNavigationControl.jsx'
import Seo from '../components/Seo.jsx'
import { useInstallPrompt } from '../hooks/useInstallPrompt.js'

const links = [
  ['about', 'nav.about'], ['skills', 'nav.skills'], ['projects', 'nav.projects'],
  ['education', 'nav.education'], ['certificates', 'nav.certificates'],
  ['achievements', 'nav.achievements'], ['journey', 'nav.journey'],
  ['experience', 'nav.experience'], ['blog', 'nav.blog'], ['contact', 'nav.contact'],
]

export default function PublicLayout() {
  const [open, setOpen] = useState(false)
  const { lang, setLang } = useLanguage()
  const { theme, setTheme, textSize, setTextSize } = useTheme()
  const { settings } = useSettings()
  const location = useLocation()
  const { canInstall, install } = useInstallPrompt()
  const enabled = settings?.languages?.enabled || ['en', 'te', 'hi']
  const pageTitle = location.pathname === '/projects'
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
                  : settings?.siteTitle || t('app.name')

  const goSection = (id) => {
    setOpen(false)
    if (location.pathname !== '/portfolio') {
      window.location.href = `/portfolio#${id}`
      return
    }

    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' })
  }

  return (
    <div className="min-h-screen">
      <Seo title={pageTitle} description={settings?.siteTitle ? `${settings.siteTitle} personal portfolio` : 'Sample Developer personal portfolio'} />
      <a href="#main-content" className="fixed left-3 top-3 z-[100] -translate-y-20 rounded-lg bg-accent px-3 py-2 text-white focus:translate-y-0">Skip to content</a>
      <header className="glass sticky top-0 z-40 border-x-0 border-t-0">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6">
          <NavLink to="/" className="font-bold tracking-tight">{settings?.siteTitle || t('app.name')}</NavLink>
          <nav className="hidden items-center gap-1 xl:flex" aria-label={t('nav.portfolio')}>
            {links.map(([id, label]) => (
              <button key={id} type="button" onClick={() => goSection(id)} className="rounded-lg px-2 py-2 text-xs text-muted hover:text-text">{t(label)}</button>
            ))}
          </nav>
          <div className="flex items-center gap-2">
            {canInstall ? <button type="button" onClick={install} className="h-10 items-center rounded-xl border border-border px-3 text-sm">Install app</button> : null}
            <VoiceNavigationControl />
            <label className="sr-only" htmlFor="language-switcher">{t('language.title')}</label>
            <select id="language-switcher" value={lang} onChange={(event) => setLang(event.target.value)} className="h-10 rounded-xl border border-border bg-surface px-2 text-sm">
              {enabled.includes('en') ? <option value="en">English</option> : null}
              {enabled.includes('te') ? <option value="te">తెలుగు</option> : null}
              {enabled.includes('hi') ? <option value="hi">हिन्दी</option> : null}
            </select>
            <div className="hidden items-center rounded-xl border border-border sm:flex" aria-label={t('textsize.label')}>
              {['A-', 'A', 'A+'].map((size) => <button key={size} type="button" onClick={() => setTextSize(size)} className={`h-10 px-2 text-xs ${textSize === size ? 'text-accent' : 'text-muted'}`}>{size}</button>)}
            </div>
            <button type="button" onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')} className="grid h-10 w-10 place-items-center rounded-xl border border-border bg-surface" aria-label={t('theme.toggle')}>{theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}</button>
            <button type="button" onClick={() => setOpen(true)} className="grid h-10 w-10 place-items-center rounded-xl border border-border xl:hidden" aria-label={t('nav.portfolio')}><Menu size={20} /></button>
          </div>
        </div>
      </header>
      {open ? (
        <div className="fixed inset-0 z-50 bg-slate-950/70 xl:hidden" role="presentation" onMouseDown={(event) => event.target === event.currentTarget && setOpen(false)}>
          <aside className="glass h-full w-[280px] p-5">
            <div className="mb-5 flex justify-end"><button type="button" onClick={() => setOpen(false)} className="grid h-10 w-10 place-items-center" aria-label={t('common.close')}><X size={20} /></button></div>
            <nav className="grid gap-1">{links.map(([id, label]) => <button key={id} type="button" onClick={() => goSection(id)} className="rounded-lg px-3 py-3 text-left text-muted hover:bg-border/40 hover:text-text">{t(label)}</button>)}</nav>
          </aside>
        </div>
      ) : null}
      <div id="main-content"><Outlet /></div>
      <AIChatWidget />
      <footer className="border-t border-border px-4 py-8 text-center text-sm text-muted">© {new Date().getFullYear()} {settings?.siteTitle || t('app.name')}</footer>
    </div>
  )
}
