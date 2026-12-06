import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Badge, EmptyState, ErrorState, ProgressBar, Skeleton, Tabs } from '../components/ui/UI.jsx'
import AchievementsSection from '../components/public/AchievementsSection.jsx'
import CertificatesSection from '../components/public/CertificatesSection.jsx'
import ContactSection from '../components/public/ContactSection.jsx'
import EducationSection from '../components/public/EducationSection.jsx'
import ExperienceSection from '../components/public/ExperienceSection.jsx'
import JourneySection from '../components/public/JourneySection.jsx'
import SocialLinks from '../components/public/SocialLinks.jsx'
import { getPublicProfile } from '../services/profile.js'
import { getSkills } from '../services/skills.js'
import { normaliseError } from '../services/http.js'
import { useLanguage } from '../context/LanguageContext.jsx'
import { sanitizePublicProfile, sanitizePublicRecords } from '../utils/publicPortfolio.js'

const skillCategoryLabels = {
  frontend: 'Frontend',
  backend: 'Backend',
  database: 'Database',
  programming: 'Programming languages',
  tools: 'Tools',
  soft: 'Other skills',
}

function AboutPage() {
  const { l } = useLanguage()
  const [state, setState] = useState({ loading: true, data: null, error: null })
  const load = useCallback(async () => {
    setState((current) => ({ ...current, loading: true, error: null }))
    try {
      const result = await getPublicProfile()
      setState({ loading: false, data: sanitizePublicProfile(result.data), error: null })
    } catch (error) {
      setState({ loading: false, data: null, error: normaliseError(error) })
    }
  }, [])

  useEffect(() => { void load() }, [load])

  const profile = state.data
  const biography = [l(profile?.introduction), l(profile?.summary), l(profile?.careerObjective)].filter(Boolean)
  const hasPublicDetails = Boolean(profile && (
    profile.fullName || l(profile.headline) || biography.length || profile.location || profile.photo || profile.socialLinks.length
  ))

  return (
    <section aria-labelledby="about-page-title" className="portfolio-section !pt-8">
      <p className="portfolio-kicker">About</p>
      <h1 id="about-page-title" className="mt-2 text-page-title text-text">A little about the person behind the work</h1>
      {state.loading ? <div className="mt-7"><Skeleton className="h-72" label="Loading public profile" /></div> : null}
      {state.error ? <div className="mt-7"><ErrorState message={state.error.message} onRetry={load} /></div> : null}
      {!state.loading && !state.error && !hasPublicDetails ? <div className="mt-7"><EmptyState title="No public profile details are available" /></div> : null}
      {hasPublicDetails ? (
        <article className="portfolio-panel mt-7 grid gap-8 p-5 sm:p-8 lg:grid-cols-[minmax(12rem,18rem)_1fr] lg:items-start">
          {profile.photo?.url ? (
            <img src={profile.photo.url} alt={profile.fullName ? `${profile.fullName} profile photograph` : 'Portfolio owner'} width="600" height="600" loading="lazy" decoding="async" className="aspect-square w-full rounded-[1.5rem] border border-border object-cover" />
          ) : null}
          <div className="min-w-0">
            {profile.fullName ? <h2 className="text-2xl font-bold">{profile.fullName}</h2> : null}
            {l(profile.headline) ? <p className="mt-2 text-lg font-medium text-accent">{l(profile.headline)}</p> : null}
            {profile.location ? <p className="mt-3 text-sm text-muted">{profile.location}</p> : null}
            <div className="mt-5 space-y-4">
              {biography.map((paragraph, index) => <p key={`${index}-${paragraph.slice(0, 24)}`} className="leading-7 text-muted">{paragraph}</p>)}
            </div>
            {profile.languagesKnown.length ? (
              <div className="mt-6">
                <h3 className="text-sm font-semibold">Languages</h3>
                <div className="mt-2 flex flex-wrap gap-2">{profile.languagesKnown.map((language) => <Badge key={language} tone="neutral">{language}</Badge>)}</div>
              </div>
            ) : null}
            {profile.socialLinks.length ? <div className="mt-6"><SocialLinks links={profile.socialLinks} /></div> : null}
          </div>
        </article>
      ) : null}
    </section>
  )
}

function SkillsPage() {
  const { l } = useLanguage()
  const [state, setState] = useState({ loading: true, data: [], error: null })
  const [activeCategory, setActiveCategory] = useState('')
  const load = useCallback(async () => {
    setState((current) => ({ ...current, loading: true, error: null }))
    try {
      const result = await getSkills()
      const skills = sanitizePublicRecords('skill', result.data)
      setState({ loading: false, data: skills, error: null })
      setActiveCategory((current) => skills.some((skill) => skill.category === current) ? current : (skills[0]?.category || ''))
    } catch (error) {
      setState({ loading: false, data: [], error: normaliseError(error) })
    }
  }, [])

  useEffect(() => { void load() }, [load])

  const categories = useMemo(() => [...new Set(state.data.map((skill) => skill.category || 'other'))], [state.data])
  const filtered = state.data.filter((skill) => (skill.category || 'other') === activeCategory)

  return (
    <section aria-labelledby="skills-page-title" className="portfolio-section !pt-8">
      <p className="portfolio-kicker">Tools and craft</p>
      <h1 id="skills-page-title" className="mt-2 text-page-title text-text">Skills</h1>
      <p className="mt-3 text-muted">Published skills and proficiency information returned by the portfolio API.</p>
      {state.loading ? <div className="mt-7 grid gap-4 sm:grid-cols-2 lg:grid-cols-3"><Skeleton className="h-40" /><Skeleton className="h-40" /><Skeleton className="h-40" /></div> : null}
      {state.error ? <div className="mt-7"><ErrorState message={state.error.message} onRetry={load} /></div> : null}
      {!state.loading && !state.error && state.data.length === 0 ? <div className="mt-7"><EmptyState title="No public skills are available" /></div> : null}
      {!state.loading && !state.error && state.data.length > 0 ? (
        <>
          <div className="mt-6">
            <Tabs items={categories.map((category) => ({ value: category, label: skillCategoryLabels[category] || category }))} active={activeCategory} onChange={setActiveCategory} />
          </div>
          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {filtered.map((skill) => (
              <article key={skill.id || `${skill.category}-${skill.name}`} className="portfolio-panel p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <h2 className="text-lg font-bold">{skill.name}</h2>
                  {skill.status ? <Badge tone={skill.status === 'mastered' ? 'success' : skill.status === 'learning' ? 'warning' : 'accent'}>{skill.status}</Badge> : null}
                </div>
                {skill.levelLabel ? <p className="mt-2 text-sm text-muted">{l(skill.levelLabel)}</p> : null}
                {Number.isFinite(skill.level) ? <div className="mt-5"><ProgressBar value={skill.level} label={`${skill.name} proficiency`} /></div> : null}
              </article>
            ))}
          </div>
        </>
      ) : null}
    </section>
  )
}

export default function PublicPortfolioSectionPage({ section }) {
  let content
  switch (section) {
    case 'about':
      content = <AboutPage />
      break
    case 'skills':
      content = <SkillsPage />
      break
    case 'career':
      content = <><ExperienceSection /><JourneySection /></>
      break
    case 'education':
      content = <EducationSection />
      break
    case 'certificates':
      content = <CertificatesSection />
      break
    case 'achievements':
      content = <AchievementsSection />
      break
    case 'contact':
      content = <ContactSection />
      break
    default:
      content = <EmptyState title="This portfolio page is unavailable" />
  }

  return (
    <main className="mx-auto w-full max-w-7xl px-page pb-12">
      <Link to="/" className="inline-flex min-h-11 items-center gap-2 rounded-control text-sm font-semibold text-accent hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent">
        Back to portfolio home
      </Link>
      {content}
    </main>
  )
}
