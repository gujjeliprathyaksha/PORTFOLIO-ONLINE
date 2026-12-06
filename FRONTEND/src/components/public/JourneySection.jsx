import { useEffect, useState } from 'react'
import { CheckCircle2, Clock3, Flag, Target } from 'lucide-react'
import { getCareer } from '../../services/career.js'
import { normaliseError } from '../../services/http.js'
import { Badge, Card, EmptyState, ErrorState, ProgressBar, Skeleton, Tabs } from '../ui/UI.jsx'
import { useLanguage } from '../../context/LanguageContext.jsx'
import { careerTypes, groupCareerMilestones } from '../../utils/journey.js'

const laneLabels = {
  course_completed: 'Completed courses',
  currently_learning: 'Currently learning',
  goal_completed: 'Completed goals',
  upcoming_goal: 'Upcoming goals',
}

const laneIcons = {
  course_completed: CheckCircle2,
  currently_learning: Clock3,
  goal_completed: Flag,
  upcoming_goal: Target,
}

export default function JourneySection() {
  const { l } = useLanguage()
  const [state, setState] = useState({ loading: true, data: [], error: null })
  const [lane, setLane] = useState(careerTypes[0])
  const load = async () => {
    setState((current) => ({ ...current, loading: true, error: null }))
    try {
      const result = await getCareer()
      setState({ loading: false, data: result.data || [], error: null })
    } catch (error) {
      setState({ loading: false, data: [], error: normaliseError(error) })
    }
  }
  useEffect(() => { load() }, [])
  const groups = groupCareerMilestones(state.data)
  return (
    <section id="journey" className="scroll-mt-24 pt-16">
      <h2 className="page-title">Career journey</h2>
      {state.loading ? <div className="mt-6"><Skeleton className="h-64" /></div> : null}
      {state.error ? <div className="mt-6"><ErrorState message={state.error.message} onRetry={load} /></div> : null}
      {!state.loading && !state.error ? (
        <>
          <div className="mt-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
            {careerTypes.map((type) => {
              const Icon = laneIcons[type]
              return <Card key={type} className="p-4"><div className="flex items-center gap-3"><div className="grid h-9 w-9 place-items-center rounded-xl bg-accent/15 text-accent"><Icon size={18} /></div><div><p className="text-xl font-bold">{groups[type].length}</p><p className="text-xs text-muted">{laneLabels[type]}</p></div></div></Card>
            })}
          </div>
          <div className="mt-6"><Tabs items={careerTypes.map((type) => ({ value: type, label: laneLabels[type] }))} active={lane} onChange={setLane} /></div>
          {groups[lane].length === 0 ? <div className="mt-6"><EmptyState /></div> : (
            <div className="mt-6 grid gap-4 md:grid-cols-2">
              {groups[lane].map((item) => (
                <Card key={item.id}>
                  <Badge tone={item.type === 'currently_learning' ? 'accent' : item.type === 'upcoming_goal' ? 'warning' : 'success'}>{laneLabels[item.type]}</Badge>
                  <h3 className="mt-4 text-lg font-bold">{l(item.title)}</h3>
                  {item.description ? <p className="mt-2 text-sm text-muted">{l(item.description)}</p> : null}
                  {item.type === 'currently_learning' ? <div className="mt-5"><ProgressBar value={item.progress} /></div> : null}
                  {item.type === 'upcoming_goal' && item.targetDate ? <p className="mt-4 text-sm text-muted">Target: {item.targetDate}</p> : null}
                  {item.date ? <p className="mt-4 text-xs text-muted">{item.date}</p> : null}
                </Card>
              ))}
            </div>
          )}
          {state.data.length > 0 ? (
            <div className="mt-8 border-l border-border pl-5">
              {state.data.slice().sort((a, b) => new Date(b.date || b.targetDate || 0) - new Date(a.date || a.targetDate || 0)).map((item) => (
                <div key={`timeline-${item.id}`} className="relative pb-5"><span className="absolute -left-[27px] top-1 h-2 w-2 rounded-full bg-accent" /><p className="text-sm font-semibold">{l(item.title)}</p><p className="mt-1 text-xs text-muted">{item.date || item.targetDate}</p></div>
              ))}
            </div>
          ) : null}
        </>
      ) : null}
    </section>
  )
}
