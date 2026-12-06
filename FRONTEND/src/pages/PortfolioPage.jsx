import { useEffect, useState } from 'react'
import { Braces, CodeXml, Database, Server, Wrench, Code2 } from 'lucide-react'
import { getPublicProfile } from '../services/profile.js'
import { getSkills } from '../services/skills.js'
import { normaliseError } from '../services/http.js'
import { Badge, Card, EmptyState, ErrorState, ProgressBar, Skeleton, Tabs } from '../components/ui/UI.jsx'
import SocialLinks from '../components/public/SocialLinks.jsx'
import { useLanguage } from '../context/LanguageContext.jsx'
import { t } from '../i18n'
import { useDocumentTitle } from '../hooks/useDocumentTitle.js'
import { getProjects } from '../services/projects.js'
import GithubSection from '../components/github/GithubSection.jsx'
import { useSettings } from '../context/SettingsContext.jsx'
import { Link } from 'react-router-dom'
import { ExternalLink, Github } from 'lucide-react'
import JourneySection from '../components/public/JourneySection.jsx'
import ExperienceSection from '../components/public/ExperienceSection.jsx'
import ContactSection from '../components/public/ContactSection.jsx'
import EducationSection from '../components/public/EducationSection.jsx'
import CertificatesSection from '../components/public/CertificatesSection.jsx'
import AchievementsSection from '../components/public/AchievementsSection.jsx'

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

export function groupSkillsByCategory(items = []) {
  return items.reduce((groups, skill) => {
    const key = skill.category || 'other'
    groups[key] = [...(groups[key] || []), skill]
    return groups
  }, {})
}

export default function PortfolioPage() {
  const { lang, l } = useLanguage()
  useDocumentTitle(t('nav.portfolio'))
  const [profile, setProfile] = useState({ loading: true, data: null, error: null })
  const [skills, setSkills] = useState({ loading: true, data: [], error: null })
  const [category, setCategory] = useState('frontend')
  const [featured, setFeatured] = useState({ loading: true, data: [] })
  const { settings } = useSettings()

  const load = async () => {
    setProfile((current) => ({ ...current, loading: true, error: null }))
    setSkills((current) => ({ ...current, loading: true, error: null }))
    try {
      const [profileResult, skillsResult] = await Promise.all([getPublicProfile(), getSkills()])
      setProfile({ loading: false, data: profileResult.data, error: null })
      setSkills({ loading: false, data: skillsResult.data || [], error: null })
    } catch (error) {
      const normalized = normaliseError(error)
      setProfile({ loading: false, data: null, error: normalized })
      setSkills({ loading: false, data: [], error: normalized })
    }
  }

  useEffect(() => { load() }, [])
  useEffect(() => {
    getProjects({ featured: true, limit: 6 }).then((result) => setFeatured({ loading: false, data: result.data || [] })).catch(() => setFeatured({ loading: false, data: [] }))
  }, [])

  const filtered = skills.data.filter((skill) => skill.category === category)

  return (
    <main className="page-shell">
      <section id="about" className="scroll-mt-24">
        <p className="text-sm font-semibold text-accent">{t('portfolio.about')}</p>
        {profile.loading ? <div className="mt-5 grid gap-5 md:grid-cols-[240px_1fr]"><Skeleton className="h-64" /><Skeleton className="h-64" /></div> : null}
        {profile.error ? <div className="mt-5"><ErrorState message={profile.error.message} onRetry={load} /></div> : null}
        {!profile.loading && !profile.error && !profile.data ? <EmptyState /> : null}
        {profile.data ? (
          <div className="mt-5 grid gap-5 md:grid-cols-[240px_1fr]">
            <Card className="p-3">
              {profile.data.photo?.url ? <img src={profile.data.photo.url} alt={profile.data.fullName} width="600" height="600" loading="lazy" decoding="async" className="aspect-square w-full rounded-xl object-cover" /> : <div className="grid aspect-square place-items-center rounded-xl bg-border/30 text-5xl font-bold text-accent">{profile.data.fullName?.charAt(0)}</div>}
            </Card>
            <Card>
              <h1 className="text-3xl font-bold">{profile.data.fullName}</h1>
              <p className="mt-2 text-lg text-accent">{l(profile.data.headline, lang)}</p>
              <p className="mt-5 leading-7 text-muted">{l(profile.data.introduction, lang)}</p>
              <div className="mt-5 grid gap-4 sm:grid-cols-2">
                <div><p className="text-xs font-semibold uppercase text-muted">{t('portfolio.objective')}</p><p className="mt-1">{l(profile.data.careerObjective, lang)}</p></div>
                <div><p className="text-xs font-semibold uppercase text-muted">{t('portfolio.summary')}</p><p className="mt-1">{l(profile.data.summary, lang)}</p></div>
                <div><p className="text-xs font-semibold uppercase text-muted">{t('portfolio.location')}</p><p className="mt-1">{profile.data.location}</p></div>
                <div><p className="text-xs font-semibold uppercase text-muted">{t('portfolio.languages')}</p><p className="mt-1">{profile.data.languagesKnown?.join(', ')}</p></div>
              </div>
              <div className="mt-5">
                <a className="text-sm text-accent" href={`mailto:${profile.data.email}`}>{profile.data.email}</a>
                {profile.data.phone ? <p className="mt-1 text-sm text-muted">{profile.data.phone}</p> : null}
              </div>
              <div className="mt-5"><SocialLinks links={profile.data.socialLinks} /></div>
            </Card>
          </div>
        ) : null}
      </section>

      <section id="skills" className="scroll-mt-24 pt-16">
        <p className="text-sm font-semibold text-accent">{t('portfolio.skills')}</p>
        <h2 className="mt-2 page-title">{t('portfolio.skills')}</h2>
        {skills.loading ? <div className="mt-6 grid gap-4 md:grid-cols-2 lg:grid-cols-3"><Skeleton className="h-40" /><Skeleton className="h-40" /><Skeleton className="h-40" /></div> : null}
        {skills.error ? <div className="mt-6"><ErrorState message={skills.error.message} onRetry={load} /></div> : null}
        {!skills.loading && !skills.error ? (
          <>
            <div className="mt-6"><Tabs items={categories.map(([value, label]) => ({ value, label }))} active={category} onChange={setCategory} /></div>
            {filtered.length === 0 ? <div className="mt-6"><EmptyState /></div> : (
              <div className="mt-6 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                {filtered.map((skill) => {
                  const Icon = skillIcons[skill.icon] || skillIcons.default
                  return (
                    <Card key={skill.id}>
                      <div className="flex items-start justify-between"><div className="grid h-11 w-11 place-items-center rounded-xl bg-accent/15 text-accent"><Icon size={21} /></div><Badge tone={skill.status === 'mastered' ? 'success' : skill.status === 'learning' ? 'warning' : 'accent'}>{t(`skill.status.${skill.status}`)}</Badge></div>
                      <h3 className="mt-5 text-lg font-bold">{skill.name}</h3>
                      {skill.levelLabel ? <p className="mt-1 text-sm text-muted">{skill.levelLabel}</p> : null}
                      <div className="mt-5"><ProgressBar value={skill.level} label={t('skill.level')} /></div>
                    </Card>
                  )
                })}
              </div>
            )}
          </>
        ) : null}
      </section>
      <EducationSection />
      <CertificatesSection />
      <AchievementsSection />
      <JourneySection />
      <ExperienceSection />
      <section id="projects" className="scroll-mt-24 pt-16">
        <h2 className="page-title">{t('nav.projects')}</h2>
        {featured.loading ? <div className="mt-6 grid gap-4 md:grid-cols-2 lg:grid-cols-3"><Skeleton className="h-64" /><Skeleton className="h-64" /><Skeleton className="h-64" /></div> : null}
        {featured.data.length === 0 && !featured.loading ? <div className="mt-6"><EmptyState /></div> : null}
        <div className="mt-6 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {featured.data.map((project) => (
            <Card key={project.id} className="h-full">
              {project.screenshots?.[0]?.url ? <img src={project.screenshots[0].url} alt="" width="800" height="440" loading="lazy" decoding="async" className="h-44 w-full rounded-xl object-cover" /> : <div className="h-44 rounded-xl bg-gradient-to-br from-indigo-500/20 to-sky-400/10" />}
              <h3 className="mt-4 text-xl font-bold">{l(project.title, lang)}</h3>
              <p className="mt-2 text-sm text-muted">{l(project.shortDescription, lang)}</p>
              <div className="mt-4 flex flex-wrap gap-2">{(project.techStack || []).map((tech) => <Badge key={tech} tone="neutral">{tech}</Badge>)}</div>
              <div className="mt-5 flex items-center justify-between"><Link to={`/projects/${project.slug}`} className="text-sm font-semibold text-accent">{t('common.next')}</Link><div className="flex gap-2">{project.githubUrl ? <a href={project.githubUrl} target="_blank" rel="noopener noreferrer" aria-label={t('project.github')}><Github size={18} /></a> : null}{project.liveUrl ? <a href={project.liveUrl} target="_blank" rel="noopener noreferrer" aria-label={t('project.live')}><ExternalLink size={18} /></a> : null}</div></div>
            </Card>
          ))}
        </div>
      </section>
      <GithubSection enabled={settings?.features?.github} username={settings?.githubUsername} />
      <ContactSection />
    </main>
  )
}
