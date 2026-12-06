import { useNavigate } from 'react-router-dom'
import { motion, useReducedMotion } from 'framer-motion'
import { useLanguage } from '../context/LanguageContext.jsx'
import { useSettings } from '../context/SettingsContext.jsx'
import { Card } from '../components/ui/UI.jsx'
import { t } from '../i18n'

const choices = [
  { lang: 'en', title: 'English', native: 'English' },
  { lang: 'te', title: 'Telugu', native: 'తెలుగు' },
  { lang: 'hi', title: 'Hindi', native: 'हिन्दी' },
]

export default function LanguagePage() {
  const { setLang } = useLanguage()
  const { settings } = useSettings()
  const navigate = useNavigate()
  const reduceMotion = useReducedMotion()
  const enabled = settings?.languages?.enabled || ['en', 'te', 'hi']
  const choose = (lang) => {
    setLang(lang)
    navigate('/')
  }
  return (
    <main className="page-shell grid min-h-screen place-items-center">
      <section className="w-full max-w-4xl">
        <h1 className="page-title text-center">{t('language.title')}</h1>
        <div className="mt-8 grid gap-4 sm:grid-cols-3">
          {choices.filter((choice) => enabled.includes(choice.lang)).map((choice, index) => (
            <motion.button key={choice.lang} type="button" onClick={() => choose(choice.lang)} initial={reduceMotion ? false : { opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: reduceMotion ? 0 : index * 0.08 }}>
              <Card className="min-h-40 w-full text-center transition hover:-translate-y-1 hover:border-accent/60"><span className="text-3xl font-bold">{choice.native}</span><p className="mt-3 text-sm text-muted">{choice.title}</p></Card>
            </motion.button>
          ))}
        </div>
      </section>
    </main>
  )
}
