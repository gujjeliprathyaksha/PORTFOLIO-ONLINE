import { useEffect, useState } from 'react'
import { Award, Briefcase, Trophy, Users, Flag } from 'lucide-react'
import { getAchievements } from '../../services/achievements.js'
import { normaliseError } from '../../services/http.js'
import { Badge, Card, EmptyState, ErrorState, Select, Skeleton } from '../ui/UI.jsx'
import { useLanguage } from '../../context/LanguageContext.jsx'
import { t } from '../../i18n'

const icons = { hackathon: Trophy, training: Briefcase, award: Award, competition: Users, milestone: Flag }

export default function AchievementsSection() {
  const { l } = useLanguage()
  const [state, setState] = useState({ loading: true, data: [], error: null })
  const [type, setType] = useState('')
  const load = async () => {
    setState((current) => ({ ...current, loading: true, error: null }))
    try {
      const result = await getAchievements()
      setState({ loading: false, data: result.data || [], error: null })
    } catch (error) {
      setState({ loading: false, data: [], error: normaliseError(error) })
    }
  }
  useEffect(() => { load() }, [])
  const filtered = state.data
    .filter((item) => !type || item.type === type)
    .slice()
    .sort((a, b) => new Date(b.date || 0) - new Date(a.date || 0))
  return (
    <section id="achievements" className="scroll-mt-24 pt-16">
      <div className="flex flex-wrap items-end justify-between gap-4"><h2 className="page-title">{t('nav.achievements')}</h2><Select label="Type" value={type} onChange={(event) => setType(event.target.value)}><option value="">All</option>{['hackathon', 'training', 'award', 'competition', 'milestone'].map((item) => <option key={item} value={item}>{item}</option>)}</Select></div>
      {state.loading ? <div className="mt-6 grid gap-4 md:grid-cols-2"><Skeleton className="h-40" /><Skeleton className="h-40" /></div> : null}
      {state.error ? <div className="mt-6"><ErrorState message={state.error.message} onRetry={load} /></div> : null}
      {!state.loading && !state.error && filtered.length === 0 ? <div className="mt-6"><EmptyState /></div> : null}
      {filtered.length > 0 ? <div className="mt-6 grid gap-4 md:grid-cols-2">{filtered.map((item) => {
        const Icon = icons[item.type] || Award
        return <Card key={item.id}><div className="flex items-start gap-4"><div className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-accent/15 text-accent"><Icon size={20} /></div><div><Badge tone="neutral">{item.type}</Badge><h3 className="mt-3 font-bold">{l(item.title)}</h3>{item.organization ? <p className="mt-1 text-sm text-accent">{item.organization}</p> : null}{item.date ? <p className="mt-1 text-xs text-muted">{new Date(item.date).toLocaleDateString()}</p> : null}{item.description ? <p className="mt-3 text-sm leading-6 text-muted">{l(item.description)}</p> : null}</div></div></Card>
      })}</div> : null}
    </section>
  )
}
