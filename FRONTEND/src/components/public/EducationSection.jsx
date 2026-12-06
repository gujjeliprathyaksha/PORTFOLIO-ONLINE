import { useEffect, useState } from 'react'
import { getEducation } from '../../services/education.js'
import { normaliseError } from '../../services/http.js'
import { Badge, Card, EmptyState, ErrorState, Skeleton } from '../ui/UI.jsx'
import { useLanguage } from '../../context/LanguageContext.jsx'
import { formatEducationGrade, formatEndYear } from '../../utils/education.js'
import { t } from '../../i18n'

export default function EducationSection() {
  const { l } = useLanguage()
  const [state, setState] = useState({ loading: true, data: [], error: null })
  const load = async () => {
    setState((current) => ({ ...current, loading: true, error: null }))
    try {
      const result = await getEducation()
      setState({ loading: false, data: result.data || [], error: null })
    } catch (error) {
      setState({ loading: false, data: [], error: normaliseError(error) })
    }
  }
  useEffect(() => { load() }, [])
  return (
    <section id="education" className="scroll-mt-24 pt-16">
      <h2 className="page-title">{t('nav.education')}</h2>
      {state.loading ? <div className="mt-6 space-y-4"><Skeleton className="h-40" /><Skeleton className="h-40" /></div> : null}
      {state.error ? <div className="mt-6"><ErrorState message={state.error.message} onRetry={load} /></div> : null}
      {!state.loading && !state.error && state.data.length === 0 ? <div className="mt-6"><EmptyState /></div> : null}
      {state.data.length > 0 ? (
        <div className="relative mt-6 space-y-5 before:absolute before:bottom-5 before:left-4 before:top-5 before:w-px before:bg-border sm:before:left-5">
          {state.data.map((item) => (
            <article key={item.id} className="relative pl-10 sm:pl-14">
              <span className="absolute left-2.5 top-6 h-3 w-3 rounded-full border-2 border-background bg-accent sm:left-3.5" />
              <Card>
                <div className="flex flex-wrap items-start justify-between gap-3"><Badge tone="accent">{item.level}</Badge><p className="text-sm font-semibold text-muted">{item.startYear} - {formatEndYear(item.endYear)}</p></div>
                <h3 className="mt-4 text-xl font-bold">{item.institution}</h3>
                {item.course ? <p className="mt-2 font-medium text-accent">{l(item.course)}</p> : null}
                {item.department ? <p className="mt-1 text-sm text-muted">{item.department}</p> : null}
                {item.grade ? <p className="mt-3 text-sm font-semibold">{formatEducationGrade(item.grade, item.gradeType)}</p> : null}
                {item.achievements ? <p className="mt-3 text-sm text-muted">{item.achievements}</p> : null}
                {item.description ? <p className="mt-3 leading-7 text-muted">{l(item.description)}</p> : null}
              </Card>
            </article>
          ))}
        </div>
      ) : null}
    </section>
  )
}
