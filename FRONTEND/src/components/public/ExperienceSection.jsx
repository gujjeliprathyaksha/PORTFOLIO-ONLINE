import { useEffect, useState } from 'react'
import { getExperience } from '../../services/experience.js'
import { normaliseError } from '../../services/http.js'
import { Badge, Card, EmptyState, ErrorState, Skeleton } from '../ui/UI.jsx'
import { useLanguage } from '../../context/LanguageContext.jsx'
import { formatExperienceDates } from '../../utils/journey.js'
import { t } from '../../i18n'

export default function ExperienceSection() {
  const { l } = useLanguage()
  const [state, setState] = useState({ loading: true, data: [], error: null })
  const load = async () => {
    setState((current) => ({ ...current, loading: true, error: null }))
    try {
      const result = await getExperience()
      setState({ loading: false, data: result.data || [], error: null })
    } catch (error) {
      setState({ loading: false, data: [], error: normaliseError(error) })
    }
  }
  useEffect(() => { load() }, [])
  return (
    <section id="experience" className="scroll-mt-24 pt-16">
      <h2 className="page-title">{t('nav.experience')}</h2>
      {state.loading ? <div className="mt-6 grid gap-4 md:grid-cols-2"><Skeleton className="h-52" /><Skeleton className="h-52" /></div> : null}
      {state.error ? <div className="mt-6"><ErrorState message={state.error.message} onRetry={load} /></div> : null}
      {!state.loading && !state.error && state.data.length === 0 ? <div className="mt-6"><EmptyState /></div> : null}
      {state.data.length > 0 ? (
        <div className="mt-6 grid gap-4 md:grid-cols-2">
          {state.data.map((item) => (
            <Card key={item.id}>
              <div className="flex flex-wrap items-start justify-between gap-3"><Badge>{item.type}</Badge><p className="text-xs text-muted">{formatExperienceDates(item.startDate, item.endDate, item.isCurrent)}</p></div>
              <h3 className="mt-4 text-xl font-bold">{item.organization}</h3>
              <p className="mt-1 font-medium text-accent">{l(item.role)}</p>
              {item.location ? <p className="mt-2 text-sm text-muted">{item.location}</p> : null}
              {item.responsibilities?.length ? <ul className="mt-4 list-disc space-y-2 pl-5 text-sm text-muted">{item.responsibilities.map((responsibility, index) => <li key={index}>{l(responsibility)}</li>)}</ul> : null}
              {item.technologies?.length ? <div className="mt-5 flex flex-wrap gap-2">{item.technologies.map((technology) => <Badge key={technology} tone="neutral">{technology}</Badge>)}</div> : null}
            </Card>
          ))}
        </div>
      ) : null}
    </section>
  )
}
