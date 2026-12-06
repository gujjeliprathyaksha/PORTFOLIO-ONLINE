import { useCallback, useEffect, useMemo, useState } from 'react'
import { ArrowUpRight, BriefcaseBusiness, FileText, GraduationCap, Sparkles } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useLanguage } from '../../context/LanguageContext.jsx'
import { Badge, Card, EmptyState, ErrorState, ProgressBar, Skeleton } from '../../components/ui/UI.jsx'
import { getAdminCareer } from '../../services/career.js'
import { normaliseError } from '../../services/http.js'
import { getAdminResumes } from '../../services/resumes.js'
import { getAdminSkills } from '../../services/skills.js'
import { dateInputValue } from '../../utils/journey.js'

const loaders = {
  resumes: getAdminResumes,
  career: getAdminCareer,
  skills: getAdminSkills,
}

const initialState = Object.fromEntries(Object.keys(loaders).map((key) => [
  key,
  { loading: true, data: [], meta: null, error: null },
]))

const isMockMode = import.meta.env.VITE_USE_MOCK === 'true'

function SnapshotCard({ title, icon: Icon, href, action, resource, onRetry, emptyTitle, emptyDescription, children }) {
  let content
  if (resource.loading) {
    content = <div role="status" aria-label={`Loading ${title}`} className="space-y-3"><Skeleton className="h-5 w-2/3" /><Skeleton className="h-5 w-5/6" /></div>
  } else if (resource.error) {
    content = <ErrorState message={resource.error.message} onRetry={onRetry} />
  } else if (resource.data.length === 0) {
    content = <EmptyState title={emptyTitle} description={emptyDescription} />
  } else {
    content = children
  }

  return (
    <Card className="h-full">
      <div className="mb-4 flex items-start justify-between gap-3">
        <h2 className="flex items-center gap-2 text-lg font-semibold"><Icon size={19} className="text-accent" aria-hidden="true" />{title}</h2>
        <Link className="inline-flex min-h-10 shrink-0 items-center gap-1 rounded-control text-sm font-medium text-accent hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent" to={href}>
          {action}<ArrowUpRight size={15} aria-hidden="true" />
        </Link>
      </div>
      {content}
    </Card>
  )
}

export default function AdminResumeCareerPage() {
  const { l } = useLanguage()
  const [resources, setResources] = useState(initialState)
  const load = useCallback(async (key) => {
    setResources((current) => ({ ...current, [key]: { ...current[key], loading: true, error: null } }))
    try {
      const result = key === 'resumes'
        ? await loaders[key]()
        : await loaders[key]({ page: 1, limit: 50 })
      if (!Array.isArray(result.data)) throw new Error('The service returned an invalid list response.')
      setResources((current) => ({ ...current, [key]: { loading: false, data: result.data, meta: result.meta || null, error: null } }))
    } catch (error) {
      setResources((current) => ({ ...current, [key]: { loading: false, data: [], meta: null, error: normaliseError(error) } }))
    }
  }, [])

  useEffect(() => {
    Object.keys(loaders).forEach((key) => load(key))
  }, [load])

  const activeResume = useMemo(() => resources.resumes.data.find((resume) => resume.isActive), [resources.resumes.data])
  const learning = useMemo(() => resources.career.data.filter((item) => item.type === 'currently_learning'), [resources.career.data])
  const goals = useMemo(() => resources.career.data.filter((item) => item.type === 'upcoming_goal'), [resources.career.data])
  const skillItems = resources.skills.data.slice(0, 5)

  return (
    <main>
      <header>
        <h1 className="page-title">Resume &amp; career</h1>
        <p className="mt-2 max-w-3xl text-sm leading-6 text-muted">
          Review your uploaded resume versions, career milestones, and skill levels from the documented portfolio data.
        </p>
      </header>

      {isMockMode ? (
        <p role="status" className="mt-5 rounded-control border border-warning/30 bg-warning/5 px-4 py-3 text-sm text-text">
          Development sample data — values on this page come from the local mock API.
        </p>
      ) : null}

      <div className="mt-6 grid gap-5 xl:grid-cols-3">
        <SnapshotCard
          title="Resume versions"
          icon={FileText}
          href="/admin/resume"
          action="Manage resumes"
          resource={resources.resumes}
          onRetry={() => load('resumes')}
          emptyTitle="No resume versions"
          emptyDescription="Upload a PDF resume to manage versions and select the active one."
        >
          <div className="space-y-4">
            {activeResume ? (
              <div className="rounded-control border border-border p-3">
                <div className="flex flex-wrap items-center gap-2"><p className="font-semibold">{activeResume.title}</p><Badge tone="success">Active</Badge></div>
                {activeResume.versionLabel || activeResume.version ? <p className="mt-1 text-sm text-muted">{activeResume.versionLabel || activeResume.version}</p> : null}
              </div>
            ) : <p className="rounded-control border border-warning/30 bg-warning/5 p-3 text-sm">No active resume is selected.</p>}
            <p className="text-sm text-muted">{resources.resumes.data.length} uploaded version{resources.resumes.data.length === 1 ? '' : 's'}</p>
            <Link to="/resume" className="inline-flex min-h-10 items-center gap-1 rounded-control text-sm font-medium text-accent hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent">
              Preview or generate PDF<ArrowUpRight size={15} aria-hidden="true" />
            </Link>
          </div>
        </SnapshotCard>

        <SnapshotCard
          title="Career roadmap"
          icon={BriefcaseBusiness}
          href="/admin/career"
          action="Manage milestones"
          resource={resources.career}
          onRetry={() => load('career')}
          emptyTitle="No career milestones"
          emptyDescription="Add learning milestones or upcoming goals to start a roadmap."
        >
          <div className="space-y-5">
            {learning.length ? (
              <section aria-labelledby="learning-title">
                <h3 id="learning-title" className="mb-3 text-sm font-semibold">Currently learning</h3>
                <ul className="space-y-3">
                  {learning.slice(0, 3).map((item) => (
                    <li key={item.id}>
                      {item.progress !== undefined && item.progress !== null && String(item.progress).trim() !== '' && Number.isFinite(Number(item.progress)) && Number(item.progress) >= 0 && Number(item.progress) <= 100
                        ? <ProgressBar label={`${l(item.title) || 'Learning milestone'} — ${Number(item.progress)}%`} value={Number(item.progress)} />
                        : <p className="text-sm">{l(item.title) || 'Learning milestone'} <span className="text-muted">Progress not available</span></p>}
                    </li>
                  ))}
                </ul>
              </section>
            ) : null}
            {goals.length ? (
              <section aria-labelledby="goals-title">
                <h3 id="goals-title" className="mb-2 text-sm font-semibold">Upcoming goals</h3>
                <ul className="space-y-2">
                  {goals.slice(0, 3).map((item) => {
                    const targetDate = dateInputValue(item.targetDate)
                    return <li key={item.id} className="flex flex-wrap justify-between gap-2 text-sm"><span>{l(item.title) || 'Upcoming goal'}</span>{targetDate ? <time className="text-muted" dateTime={targetDate}>{targetDate}</time> : null}</li>
                  })}
                </ul>
              </section>
            ) : null}
            {!learning.length && !goals.length ? <p className="text-sm text-muted">Milestones exist, but none are marked as learning or upcoming goals.</p> : null}
            <Link to="/career-guidance" className="inline-flex min-h-10 items-center gap-1 rounded-control text-sm font-medium text-accent hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent">
              Request career guidance<Sparkles size={15} aria-hidden="true" />
            </Link>
          </div>
        </SnapshotCard>

        <SnapshotCard
          title="Skill progress"
          icon={GraduationCap}
          href="/admin/skills"
          action="Manage skills"
          resource={resources.skills}
          onRetry={() => load('skills')}
          emptyTitle="No skills recorded"
          emptyDescription="Add skills and set the progress level supported by your portfolio."
        >
          <ul className="space-y-4">
            {skillItems.map((skill) => {
              const level = Number(skill.level)
              return (
                <li key={skill.id}>
                  {Number.isFinite(level) && level >= 0 && level <= 100
                    ? <ProgressBar label={`${skill.name} — ${level}%`} value={level} />
                    : <p className="text-sm">{skill.name} <span className="text-muted">Progress not available</span></p>}
                  <p className="mt-1 text-xs text-muted">{skill.status}{skill.levelLabel ? ` · ${skill.levelLabel}` : ''}</p>
                </li>
              )
            })}
            {resources.skills.data.length > skillItems.length ? <li className="text-xs text-muted">Showing {skillItems.length} of {resources.skills.meta?.total ?? `${resources.skills.data.length} returned`} skills.</li> : null}
          </ul>
        </SnapshotCard>
      </div>

      <Card className="mt-6">
        <div className="flex items-center gap-2"><FileText size={18} className="text-accent" aria-hidden="true" /><h2 className="font-semibold">Contract coverage</h2></div>
        <p className="mt-2 text-sm leading-6 text-muted">
          PDF upload, resume versions, generated PDF previews, career milestones, and skill levels are supported. The contract does not define application records or statuses, interview scheduling, application-linked company or role details, resume analysis, or improvement suggestions, so those are not shown here.
        </p>
      </Card>
    </main>
  )
}
