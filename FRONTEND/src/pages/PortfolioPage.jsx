import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  ArrowDownToLine,
  ArrowRight,
  ArrowUpRight,
  Award,
  Braces,
  Code2,
  CodeXml,
  Database,
  ExternalLink,
  Github,
  GraduationCap,
  Server,
  Sparkles,
  Terminal,
  Wrench,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import { getPublicProfile } from '../services/profile.js'
import { getSkills } from '../services/skills.js'
import { getProjects } from '../services/projects.js'
import { getActiveResume } from '../services/resumes.js'
import { normaliseError } from '../services/http.js'
import { Badge, EmptyState, ErrorState, ProgressBar, Skeleton, Tabs } from '../components/ui/UI.jsx'
import SocialLinks from '../components/public/SocialLinks.jsx'
import { useLanguage } from '../context/LanguageContext.jsx'
import { t } from '../i18n'
import { sanitizePublicAsset, sanitizePublicProfile, sanitizePublicRecords } from '../utils/publicPortfolio.js'
import { useSettings } from '../context/SettingsContext.jsx'
import JourneySection from '../components/public/JourneySection.jsx'
import ExperienceSection from '../components/public/ExperienceSection.jsx'
import ContactSection from '../components/public/ContactSection.jsx'
import EducationSection from '../components/public/EducationSection.jsx'
import CertificatesSection from '../components/public/CertificatesSection.jsx'
import AchievementsSection from '../components/public/AchievementsSection.jsx'
import GithubSection from '../components/github/GithubSection.jsx'
import Seo from '../components/Seo.jsx'

const categories = [
  ['frontend', 'Frontend'], ['backend', 'Backend'], ['database', 'Database'],
  ['programming', 'Programming'], ['tools', 'Tools'], ['soft', 'Soft'],
]

const skillIcons = {
  code: CodeXml,
  server: Server,
  database: Database,
  braces: Braces,
  tools: Wrench,
  default: Code2,
}

const highlights = [
  {
    icon: CodeXml,
    title: 'Modern technologies',
    description: 'Explore the tools and technologies included in the portfolio owner’s skills and project details.',
  },
  {
    icon: Braces,
    title: 'Clean code',
    description: 'Project context and implementation details make the work easier to understand.',
  },
  {
    icon: GraduationCap,
    title: 'Continuous learning',
    description: 'Education, experience, and career milestones tell the story behind the work.',
  },
  {
    icon: Award,
    title: 'Open source',
    description: 'Shared repositories and project links are shown when the portfolio owner has provided them.',
  },
]

function PortfolioIllustration({ skills }) {
  const technologyNames = ['react', 'javascript', 'node.js', 'mongodb']
  const floatingSkills = technologyNames
    .map((name) => skills.find((skill) => skill.name.trim().toLowerCase() === name))
    .filter(Boolean)

  return (
    <div className="relative mx-auto w-full max-w-[34rem] portfolio-enter" role="img" aria-label="Illustration of a developer workspace">
      <div aria-hidden="true" className="absolute inset-8 rounded-full bg-accent/20 blur-3xl" />
      <div className="relative rounded-[1.75rem] border border-white/10 bg-[#0b1420]/95 p-3 shadow-2xl shadow-emerald-950/30 sm:p-5">
        <div className="overflow-hidden rounded-2xl border border-white/10 bg-[#0e1b28]">
          <div className="flex items-center justify-between border-b border-white/10 px-4 py-3">
            <div className="flex gap-2" aria-hidden="true">
              <span className="h-2.5 w-2.5 rounded-full bg-rose-400/80" />
              <span className="h-2.5 w-2.5 rounded-full bg-amber-300/80" />
              <span className="h-2.5 w-2.5 rounded-full bg-emerald-300/90" />
            </div>
            <span className="font-mono text-[11px] text-slate-400">workspace / portfolio</span>
            <Terminal size={15} className="text-emerald-300" aria-hidden="true" />
          </div>
          <div className="grid gap-4 p-4 font-mono text-xs leading-7 sm:grid-cols-[3.5rem_1fr] sm:p-6 sm:text-sm">
            <div className="hidden select-none text-right text-slate-600 sm:block" aria-hidden="true">01<br />02<br />03<br />04<br />05</div>
            <div aria-hidden="true">
              <p><span className="text-emerald-300">const</span> <span className="text-sky-200">portfolio</span> = {'{'}</p>
              <p className="pl-4"><span className="text-teal-200">build</span>: <span className="text-amber-200">&quot;with purpose&quot;</span>,</p>
              <p className="pl-4"><span className="text-teal-200">learn</span>: <span className="text-amber-200">&quot;every day&quot;</span>,</p>
              <p className="pl-4"><span className="text-teal-200">grow</span>: <span className="text-amber-200">true</span></p>
              <p>{'}'}<span className="ml-1 text-slate-400">;</span></p>
            </div>
          </div>
          <div className="mx-5 h-2 rounded-t-md bg-gradient-to-r from-slate-700 via-slate-500 to-slate-700" aria-hidden="true" />
        </div>
        <div className="mx-2 h-3 rounded-b-2xl bg-gradient-to-b from-slate-500 to-slate-800 sm:mx-5" aria-hidden="true" />
      </div>
      {floatingSkills.map((skill, index) => {
        const Icon = skillIcons[skill.icon] || skillIcons.default
        const placements = [
          'left-0 top-7 sm:-left-5 sm:top-10',
          'right-0 top-20 sm:-right-5 sm:top-16',
          'bottom-12 left-0 sm:-left-6',
          'bottom-2 right-1 sm:-right-4 sm:bottom-8',
        ]
        return (
          <div key={skill.id || skill.name} className={`absolute ${placements[index]} flex items-center gap-2 rounded-xl border border-border/80 bg-surface/95 px-3 py-2 text-xs font-semibold shadow-panel backdrop-blur`}>
            <Icon size={15} className="text-accent" aria-hidden="true" />
            {skill.name}
          </div>
        )
      })}
    </div>
  )
}

export function groupSkillsByCategory(items = []) {
  return items.reduce((groups, skill) => {
    const key = skill.category || 'other'
    groups[key] = [...(groups[key] || []), skill]
    return groups
  }, {})
}

export default function PortfolioPage() {
  const { lang, l } = useLanguage()
  const { settings } = useSettings()
  const [profile, setProfile] = useState({ loading: true, data: null, error: null })
  const [skills, setSkills] = useState({ loading: true, data: [], error: null })
  const [category, setCategory] = useState('frontend')
  const [featured, setFeatured] = useState({ loading: true, data: [], error: null })
  const [resume, setResume] = useState({ loading: true, data: null, error: null })

  const loadProfileAndSkills = useCallback(async () => {
    setProfile((current) => ({ ...current, loading: true, error: null }))
    setSkills((current) => ({ ...current, loading: true, error: null }))
    const [profileResult, skillsResult] = await Promise.allSettled([getPublicProfile(), getSkills()])
    if (profileResult.status === 'fulfilled') {
      setProfile({ loading: false, data: sanitizePublicProfile(profileResult.value.data), error: null })
    } else {
      setProfile({ loading: false, data: null, error: normaliseError(profileResult.reason) })
    }
    if (skillsResult.status === 'fulfilled') {
      const items = sanitizePublicRecords('skill', skillsResult.value.data)
      setSkills({ loading: false, data: items, error: null })
      if (items.length) {
        setCategory((current) => items.some((item) => (item.category || 'other') === current) ? current : (items[0].category || 'other'))
      }
    } else {
      setSkills({ loading: false, data: [], error: normaliseError(skillsResult.reason) })
    }
  }, [])

  const loadFeaturedProjects = useCallback(async () => {
    setFeatured((current) => ({ ...current, loading: true, error: null }))
    try {
      const result = await getProjects({ limit: 50 })
      const items = sanitizePublicRecords('project', result.data)
        .filter((project) => project.isFeatured)
        .slice(0, 6)
      setFeatured({ loading: false, data: items, error: null })
    } catch (error) {
      setFeatured({ loading: false, data: [], error: normaliseError(error) })
    }
  }, [])

  const loadResume = useCallback(async () => {
    setResume((current) => ({ ...current, loading: true, error: null }))
    try {
      const result = await getActiveResume()
      setResume({ loading: false, data: sanitizePublicAsset(result.data), error: null })
    } catch (error) {
      const normalized = normaliseError(error)
      setResume({
        loading: false,
        data: null,
        error: normalized.status === 404 ? null : normalized,
      })
    }
  }, [])

  useEffect(() => {
    loadProfileAndSkills()
    loadFeaturedProjects()
    loadResume()
  }, [loadFeaturedProjects, loadProfileAndSkills, loadResume])

  const skillCategories = useMemo(() => [...new Set(skills.data.map((skill) => skill.category || 'other'))], [skills.data])
  const filtered = skills.data.filter((skill) => (skill.category || 'other') === category)
  const notFound = profile.error?.status === 404
  const profileName = profile.data?.fullName || 'Portfolio'
  const seoDescription = l(profile.data?.summary) || l(profile.data?.introduction) || undefined
  const heroIntroduction = l(profile.data?.introduction)
    || l(profile.data?.summary)
    || 'A portfolio of projects, skills, and experience shared by its owner.'

  return (
    <>
      <main className="mx-auto w-full max-w-7xl px-page">
        <Seo
          title={profile.data ? l(profile.data.headline) || 'Portfolio' : 'Portfolio'}
          description={seoDescription}
          image={profile.data?.photo?.url}
          brand={profileName}
          noindex={notFound}
        />

        <section id="home" aria-labelledby="portfolio-title" className="scroll-mt-24 grid min-h-[calc(100svh-5rem)] items-center gap-12 py-14 sm:py-20 lg:grid-cols-[1.05fr_0.95fr]">
          <div className="max-w-2xl">
            <p className="portfolio-kicker inline-flex items-center gap-2 rounded-full border border-accent/25 bg-accent/10 px-4 py-2">
              <Sparkles size={15} aria-hidden="true" />
              Welcome to my Portfolio
            </p>
            <h1 id="portfolio-title" className="mt-6 text-display text-text">
              Portfolio<span className="text-accent">.</span>
            </h1>
            <p className="mt-4 text-xl font-semibold tracking-wide text-accent sm:text-2xl">Build <span className="text-muted">·</span> Learn <span className="text-muted">·</span> Grow</p>
            {profile.data?.headline ? <p className="mt-5 text-lg font-medium text-text">{l(profile.data.headline, lang)}</p> : null}
            <p className="mt-4 max-w-xl text-base leading-8 text-muted sm:text-lg">{heroIntroduction}</p>
            {profile.loading ? <div className="mt-5"><Skeleton className="h-5 max-w-sm" label="Loading profile introduction" /></div> : null}
            {profile.data?.location ? <p className="mt-4 text-sm text-muted">{profile.data.location}</p> : null}
            <div className="mt-8 flex flex-wrap gap-3">
              <a href="#projects" className="inline-flex min-h-12 items-center justify-center gap-2 rounded-control bg-accent px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-emerald-950/20 transition hover:-translate-y-0.5 hover:brightness-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-background">
                Explore projects <ArrowRight size={17} aria-hidden="true" />
              </a>
              {resume.data ? (
                <a href={resume.data.url} download target="_blank" rel="noopener noreferrer" className="inline-flex min-h-12 items-center justify-center gap-2 rounded-control border border-border bg-surface/70 px-5 py-3 text-sm font-semibold text-text transition hover:border-accent/60 hover:text-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent">
                  <ArrowDownToLine size={17} aria-hidden="true" /> Download resume
                </a>
              ) : (
                <Link to="/resume" className="inline-flex min-h-12 items-center justify-center gap-2 rounded-control border border-border bg-surface/70 px-5 py-3 text-sm font-semibold text-text transition hover:border-accent/60 hover:text-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent">
                  <ArrowDownToLine size={17} aria-hidden="true" /> Resume
                </Link>
              )}
            </div>
            {profile.data?.socialLinks.length ? <div className="mt-8"><SocialLinks links={profile.data.socialLinks} /></div> : null}
            {resume.error ? <p className="mt-4 text-sm text-muted">Resume download is temporarily unavailable.</p> : null}
          </div>
          <PortfolioIllustration skills={skills.data} />
        </section>

        <section aria-label="Portfolio highlights" className="grid gap-4 pb-8 sm:grid-cols-2 xl:grid-cols-4">
          {highlights.map(({ icon: Icon, title, description }, index) => (
            <article key={title} className="portfolio-panel p-5 transition duration-300 hover:-translate-y-1 hover:border-accent/40 portfolio-enter" style={{ animationDelay: `${index * 70}ms` }}>
              <div className="grid h-11 w-11 place-items-center rounded-2xl border border-accent/20 bg-accent/10 text-accent">
                <Icon size={21} aria-hidden="true" />
              </div>
              <h2 className="mt-5 text-base font-semibold">{title}</h2>
              <p className="mt-2 text-sm leading-6 text-muted">{description}</p>
            </article>
          ))}
        </section>

        <section id="about" aria-labelledby="about-title" className="portfolio-section">
          <div className="mb-7 max-w-2xl">
            <p className="portfolio-kicker">About me</p>
            <h2 id="about-title" className="mt-2 text-page-title text-text">A little about the person behind the work</h2>
          </div>
          {profile.loading ? <Skeleton className="h-72" label="Loading public profile" /> : null}
          {profile.error ? <ErrorState message={profile.error.message} onRetry={loadProfileAndSkills} /> : null}
          {!profile.loading && !profile.error && !profile.data ? <EmptyState title="No public profile is available" /> : null}
          {profile.data ? (
            <article className="portfolio-panel grid gap-8 p-5 sm:p-8 lg:grid-cols-[minmax(12rem,18rem)_1fr] lg:items-center">
              <div className="relative mx-auto w-full max-w-[18rem]">
                <div className="absolute -inset-2 rounded-[2rem] bg-gradient-to-br from-accent/25 to-teal-400/5 blur-xl" aria-hidden="true" />
                {profile.data.photo?.url
                  ? <img src={profile.data.photo.url} alt={profile.data.fullName || 'Portfolio owner'} width="600" height="600" loading="lazy" decoding="async" className="relative aspect-square w-full rounded-[1.75rem] border border-border object-cover" />
                  : <div className="relative grid aspect-square place-items-center rounded-[1.75rem] border border-border bg-gradient-to-br from-accent/15 via-surface to-teal-400/5 text-6xl font-bold text-accent" aria-label="No profile image provided">{profile.data.fullName?.charAt(0) || <CodeXml aria-hidden="true" />}</div>}
              </div>
              <div className="min-w-0">
                <p className="portfolio-kicker">The developer</p>
                <h3 className="mt-2 text-3xl font-bold tracking-tight">{profile.data.fullName || 'Portfolio owner'}</h3>
                {profile.data.headline ? <p className="mt-2 text-lg font-medium text-accent">{l(profile.data.headline, lang)}</p> : null}
                {profile.data.introduction || profile.data.summary ? <p className="mt-5 max-w-3xl leading-7 text-muted">{l(profile.data.introduction, lang) || l(profile.data.summary, lang)}</p> : <p className="mt-5 text-muted">The portfolio owner has not added an introduction yet.</p>}
                <div className="mt-6 flex flex-wrap gap-2">
                  {skills.data.slice(0, 4).map((skill) => <Badge key={skill.id || skill.name} tone="neutral">{skill.name}</Badge>)}
                  {profile.data.location ? <Badge tone="accent">{profile.data.location}</Badge> : null}
                </div>
                <div className="mt-7 flex flex-wrap gap-3">
                  <a href="#experience" className="inline-flex min-h-11 items-center gap-2 rounded-control border border-border px-4 py-2 text-sm font-semibold transition hover:border-accent/60 hover:text-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent">
                    Learn more <ArrowUpRight size={16} aria-hidden="true" />
                  </a>
                  {profile.data.email ? <a href={`mailto:${profile.data.email}`} className="inline-flex min-h-11 items-center gap-2 rounded-control px-4 py-2 text-sm font-semibold text-accent hover:bg-accent/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent">{profile.data.email}</a> : null}
                </div>
              </div>
            </article>
          ) : null}
        </section>

        <section id="projects" aria-labelledby="projects-title" className="portfolio-section border-t border-border/70">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="portfolio-kicker">Selected work</p>
              <h2 id="projects-title" className="mt-2 text-page-title text-text">Projects</h2>
            </div>
            <Link to="/projects" className="inline-flex min-h-11 items-center gap-2 rounded-control border border-border px-4 py-2 text-sm font-semibold transition hover:border-accent/60 hover:text-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent">
              View all projects <ArrowUpRight size={16} aria-hidden="true" />
            </Link>
          </div>
          {featured.loading ? <div className="mt-7 grid gap-5 md:grid-cols-2 lg:grid-cols-3"><Skeleton className="h-80" /><Skeleton className="h-80" /><Skeleton className="h-80" /></div> : null}
          {featured.error ? <div className="mt-7"><ErrorState message={featured.error.message} onRetry={loadFeaturedProjects} /></div> : null}
          {featured.data.length === 0 && !featured.loading && !featured.error ? <div className="mt-7"><EmptyState title="No featured projects yet" description="Published projects will appear here when the portfolio owner marks them as featured." /></div> : null}
          <div className="mt-7 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {featured.data.map((project) => {
              const projectTitle = l(project.title, lang)
              return (
                <article key={project.id || project.slug} className="portfolio-panel group flex h-full flex-col overflow-hidden transition duration-300 hover:-translate-y-1 hover:border-accent/40">
                  {project.screenshots?.[0]?.url
                    ? <img src={project.screenshots[0].url} alt={`${projectTitle} project screenshot`} width="800" height="440" loading="lazy" decoding="async" className="h-52 w-full border-b border-border object-cover transition duration-500 group-hover:scale-[1.02]" />
                    : <div className="grid h-52 place-items-center border-b border-border bg-gradient-to-br from-accent/10 via-surface to-teal-400/5 text-accent" aria-hidden="true"><Code2 size={36} /></div>}
                  <div className="flex flex-1 flex-col p-5">
                    <h3 className="text-xl font-bold">{projectTitle}</h3>
                    {project.shortDescription ? <p className="mt-2 line-clamp-3 text-sm leading-6 text-muted">{l(project.shortDescription, lang)}</p> : null}
                    <div className="mt-4 flex flex-wrap gap-2">{project.techStack.map((tech) => <Badge key={tech} tone="neutral">{tech}</Badge>)}</div>
                    <div className="mt-auto flex items-center justify-between gap-3 pt-6">
                      {project.slug ? <Link to={`/projects/${encodeURIComponent(project.slug)}`} className="inline-flex min-h-10 items-center gap-2 text-sm font-semibold text-accent hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent">View project <ArrowRight size={15} aria-hidden="true" /></Link> : <span />}
                      <div className="flex gap-3">
                        {project.githubUrl ? <a href={project.githubUrl} target="_blank" rel="noopener noreferrer" aria-label={`${projectTitle} GitHub`} className="grid h-10 w-10 place-items-center rounded-xl border border-border text-muted transition hover:border-accent hover:text-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"><Github size={17} aria-hidden="true" /></a> : null}
                        {project.liveUrl ? <a href={project.liveUrl} target="_blank" rel="noopener noreferrer" aria-label={`${projectTitle} live site`} className="grid h-10 w-10 place-items-center rounded-xl border border-border text-muted transition hover:border-accent hover:text-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"><ExternalLink size={17} aria-hidden="true" /></a> : null}
                      </div>
                    </div>
                  </div>
                </article>
              )
            })}
          </div>
        </section>

        <section id="skills" aria-labelledby="skills-title" className="portfolio-section border-t border-border/70">
          <div className="max-w-2xl">
            <p className="portfolio-kicker">Tools and craft</p>
            <h2 id="skills-title" className="mt-2 text-page-title text-text">Skills</h2>
            <p className="mt-3 text-muted">Only skills published in the portfolio are shown here.</p>
          </div>
          {skills.loading ? <div className="mt-7 grid gap-4 md:grid-cols-2 lg:grid-cols-3"><Skeleton className="h-40" /><Skeleton className="h-40" /><Skeleton className="h-40" /></div> : null}
          {skills.error ? <div className="mt-7"><ErrorState message={skills.error.message} onRetry={loadProfileAndSkills} /></div> : null}
          {!skills.loading && !skills.error ? (
            <>
              {skillCategories.length ? <div className="mt-6"><Tabs items={skillCategories.map((value) => ({ value, label: categories.find(([key]) => key === value)?.[1] || value }))} active={category} onChange={setCategory} /></div> : null}
              {filtered.length === 0 ? <div className="mt-6"><EmptyState title="No skills in this category" description="Skills will appear here when they are added to the public profile." /></div> : (
                <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {filtered.map((skill) => {
                    const Icon = skillIcons[skill.icon] || skillIcons.default
                    return (
                      <article key={skill.id || `${skill.category}-${skill.name}`} className="portfolio-panel p-5 transition duration-300 hover:-translate-y-1 hover:border-accent/40">
                        <div className="flex items-start justify-between gap-3">
                          <div className="grid h-12 w-12 place-items-center rounded-2xl border border-accent/20 bg-accent/10 text-accent"><Icon size={22} aria-hidden="true" /></div>
                          <Badge tone={skill.status === 'mastered' ? 'success' : skill.status === 'learning' ? 'warning' : 'accent'}>{t(`skill.status.${skill.status}`)}</Badge>
                        </div>
                        <h3 className="mt-5 text-lg font-bold">{skill.name}</h3>
                        {skill.levelLabel ? <p className="mt-1 text-sm text-muted">{skill.levelLabel}</p> : null}
                        {Number.isFinite(skill.level) ? <div className="mt-5"><ProgressBar value={skill.level} label={t('skill.level')} /></div> : null}
                      </article>
                    )
                  })}
                </div>
              )}
            </>
          ) : null}
        </section>

        <section className="portfolio-section border-t border-border/70" aria-label="Professional journey">
          <div className="mb-8 max-w-2xl">
            <p className="portfolio-kicker">The path so far</p>
            <h2 className="mt-2 text-page-title text-text">Career journey</h2>
          </div>
          <EducationSection />
          <ExperienceSection />
          <CertificatesSection />
          <AchievementsSection />
          <JourneySection />
        </section>

        <section id="resume" aria-labelledby="resume-title" className="portfolio-section border-t border-border/70">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="portfolio-kicker">A closer look</p>
              <h2 id="resume-title" className="mt-2 text-page-title text-text">Resume</h2>
            </div>
          </div>
          {resume.loading ? <div className="mt-6"><Skeleton className="h-28" label="Loading active resume" /></div> : null}
          {resume.error ? <div className="mt-6"><ErrorState message={resume.error.message} onRetry={loadResume} /></div> : null}
          {!resume.loading && !resume.error && !resume.data ? <div className="mt-6"><EmptyState title="No active resume is available" description="The portfolio owner has not published an active resume." /></div> : null}
          {resume.data ? (
            <article className="portfolio-panel mt-6 flex flex-wrap items-center justify-between gap-5 p-6 sm:p-8">
              <div className="flex items-center gap-4">
                <div className="grid h-12 w-12 place-items-center rounded-2xl bg-accent/10 text-accent"><ArrowDownToLine size={22} aria-hidden="true" /></div>
                <div><h3 className="font-semibold">Download the current resume</h3><p className="mt-1 text-sm text-muted">The active file was provided by the portfolio owner.</p></div>
              </div>
              <a href={resume.data.url} download target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center gap-2 rounded-control bg-accent px-5 py-2 text-sm font-semibold text-white hover:brightness-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"><ArrowDownToLine size={17} aria-hidden="true" />Download resume</a>
            </article>
          ) : null}
          <Link to="/resume" className="mt-5 inline-flex min-h-11 items-center gap-2 rounded-control border border-border px-4 py-2 text-sm font-semibold transition hover:border-accent/60 hover:text-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent">
            Open resume options <ArrowUpRight size={16} aria-hidden="true" />
          </Link>
        </section>

        <div className="border-t border-border/70 py-14 sm:py-20">
          <GithubSection enabled={settings?.features?.github} username={settings?.githubUsername} />
          <ContactSection />
        </div>
      </main>

      <footer className="border-t border-border/80 bg-surface/40 px-page py-10">
        <div className="mx-auto flex max-w-7xl flex-col gap-7 md:flex-row md:items-center md:justify-between">
          <div>
            <Link to="/" className="inline-flex items-center gap-2 font-semibold"><span className="grid h-9 w-9 place-items-center rounded-xl border border-accent/30 bg-accent/10 text-accent"><CodeXml size={19} aria-hidden="true" /></span>{settings?.siteTitle || 'Portfolio'}</Link>
            <p className="mt-2 text-sm text-muted">Build · Learn · Grow</p>
          </div>
          <nav aria-label="Footer navigation" className="flex flex-wrap gap-x-5 gap-y-3 text-sm text-muted">
            <Link to="/" className="hover:text-accent">Home</Link>
            <Link to="/about" className="hover:text-accent">About</Link>
            <Link to="/projects" className="hover:text-accent">Projects</Link>
            <Link to="/skills" className="hover:text-accent">Skills</Link>
            <Link to="/achievements" className="hover:text-accent">Achievements</Link>
            <Link to="/contact" className="hover:text-accent">Contact</Link>
            <Link to="/welcome" className="hover:text-accent">Portfolio Online</Link>
          </nav>
          {profile.data?.socialLinks.length ? <SocialLinks links={profile.data.socialLinks} /> : null}
        </div>
        <p className="mx-auto mt-8 max-w-7xl text-xs text-muted">© {new Date().getFullYear()} {profile.data?.fullName || 'Portfolio'}</p>
      </footer>
    </>
  )
}
