import { useEffect, useState } from 'react'
import { motion, useReducedMotion } from 'framer-motion'
import { ArrowRight, Volume2, VolumeX } from 'lucide-react'
import { Navigate, useNavigate } from 'react-router-dom'
import { useLanguage } from '../context/LanguageContext.jsx'
import { useSettings } from '../context/SettingsContext.jsx'
import { useSpeech } from '../hooks/useSpeech.js'
import { getPublicProfile } from '../services/profile.js'
import { normaliseError } from '../services/http.js'
import { Card, Button, ErrorState, Skeleton } from '../components/ui/UI.jsx'
import { l, t } from '../i18n'
import { useDocumentTitle } from '../hooks/useDocumentTitle.js'

export default function WelcomePage() {
  const { lang } = useLanguage()
  const { settings } = useSettings()
  const reduceMotion = useReducedMotion()
  const navigate = useNavigate()
  const [state, setState] = useState({ loading: true, data: null, error: null })
  const speech = useSpeech(lang)
  useDocumentTitle(t('nav.welcome'))

  useEffect(() => {
    let active = true
    getPublicProfile().then((result) => {
      if (active) setState({ loading: false, data: result.data, error: null })
    }).catch((error) => {
      const normalized = normaliseError(error)
      if (active) setState({
        loading: false,
        data: null,
        error: normalized.status === 404 ? { setup: true } : normalized,
      })
    })
    return () => { active = false }
  }, [])

  if (!localStorage.getItem('pf_lang')) return <Navigate to="/language" replace />

  const startVoice = () => {
    const introduction = l(state.data?.introduction, lang)
    if (introduction) speech.speak(introduction)
  }

  return (
    <main className="relative grid min-h-[calc(100vh-4rem)] items-center overflow-hidden px-4 py-10">
      <div className="absolute inset-0 -z-10 bg-[radial-gradient(circle_at_20%_20%,rgba(99,102,241,0.18),transparent_30rem),radial-gradient(circle_at_80%_30%,rgba(56,189,248,0.12),transparent_24rem)]" />
      {state.loading ? <div className="page-shell"><Skeleton className="h-96" /></div> : null}
      {state.error?.setup ? (
        <div className="mx-auto w-full max-w-xl"><Card className="text-center"><h1 className="text-3xl font-bold">{t('welcome.setup')}</h1></Card></div>
      ) : null}
      {state.error && !state.error.setup ? <div className="mx-auto w-full max-w-xl"><ErrorState message={state.error.message} onRetry={() => window.location.reload()} /></div> : null}
      {state.data ? (
        <motion.section
          className="page-shell grid items-center gap-8 lg:grid-cols-[1fr_0.8fr]"
          initial={reduceMotion ? false : { opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: reduceMotion ? 0 : 0.7 }}
        >
          <div>
            <p className="mb-4 text-sm font-semibold uppercase tracking-[0.24em] text-accent">{settings?.siteTitle || t('welcome.eyebrow')}</p>
            <h1 className="max-w-4xl text-5xl font-bold leading-[1.05] tracking-tight sm:text-7xl">{t('welcome.title')}</h1>
            <p className="mt-5 text-2xl font-semibold">{state.data.fullName}</p>
            <p className="mt-2 max-w-xl text-lg text-muted">{l(state.data.headline, lang)}</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Button onClick={() => navigate('/portfolio')}>{t('welcome.enter')}<ArrowRight size={17} /></Button>
              <Button variant="secondary" onClick={() => navigate('/portfolio')}>{t('welcome.skip')}</Button>
              {speech.supported && settings?.features?.voice !== false ? (
                speech.speaking
                  ? <Button variant="secondary" onClick={speech.mute}><VolumeX size={17} />{t('welcome.mute')}</Button>
                  : <Button variant="secondary" onClick={startVoice}><Volume2 size={17} />{t('welcome.voiceStart')}</Button>
              ) : null}
            </div>
            {speech.error ? <p role="status" className="mt-4 max-w-xl text-sm text-amber-500">{speech.error}</p> : null}
          </div>
          <Card className="relative mx-auto w-full max-w-md overflow-hidden p-8">
            <motion.div animate={reduceMotion ? {} : { scale: [1, 1.04, 1] }} transition={{ repeat: Infinity, duration: 6 }} className="aspect-square rounded-full bg-gradient-to-br from-indigo-500/30 to-sky-400/10 p-8">
              {state.data.photo?.url ? <img src={state.data.photo.url} alt={state.data.fullName} width="600" height="600" loading="eager" decoding="async" className="h-full w-full rounded-full object-cover" /> : <div className="grid h-full place-items-center rounded-full border border-border text-6xl font-bold text-accent">{state.data.fullName?.charAt(0)}</div>}
            </motion.div>
          </Card>
        </motion.section>
      ) : null}
    </main>
  )
}
