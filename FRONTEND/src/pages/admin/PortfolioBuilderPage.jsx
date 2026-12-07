import { ArrowUpRight, Award, BriefcaseBusiness, FileText, FolderKanban, GraduationCap, Link2, Sparkles, UserRound, Wrench } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Badge, Card } from '../../components/ui/UI.jsx'
import { t } from '../../i18n'

const modules = [
  {
    title: 'Profile, About, contact & social links',
    description: 'Edit the profile fields, translated introduction and summary, contact details, and social links defined by the profile API.',
    to: '/admin/profile',
    icon: UserRound,
    actions: 'Update',
  },
  {
    title: 'Skills',
    description: 'Manage the documented name, category, level, status, and icon fields.',
    to: '/admin/skills',
    icon: Wrench,
    actions: 'Create · Edit · Delete · Visibility · Order',
  },
  {
    title: 'Education',
    description: 'Manage education records and their documented institution, course, dates, and grades.',
    to: '/admin/education',
    icon: GraduationCap,
    actions: 'Create · Edit · Delete · Visibility · Order',
  },
  {
    title: 'Experience & internships',
    description: 'Use the experience type field for work, freelance, training, or internship records.',
    to: '/admin/experience',
    icon: BriefcaseBusiness,
    actions: 'Create · Edit · Delete · Visibility · Order',
  },
  {
    title: 'Certifications',
    description: 'Manage certificate details and upload the supported image or PDF assets.',
    to: '/admin/certificates',
    icon: Award,
    actions: 'Create · Edit · Delete · Visibility · Order',
  },
  {
    title: 'Achievements',
    description: 'Manage dated achievement records with the supported image field.',
    to: '/admin/achievements',
    icon: Award,
    actions: 'Create · Edit · Delete · Visibility · Order',
  },
  {
    title: 'Projects',
    description: 'Edit project content, set draft or published status, and control visibility.',
    to: '/admin/projects',
    icon: FolderKanban,
    actions: 'Create · Edit · Delete · Visibility · Draft/Publish · Order',
  },
  {
    title: 'Career milestones & goals',
    description: 'Use the documented career milestone types for completed and upcoming goals.',
    to: '/admin/career',
    icon: Sparkles,
    actions: 'Create · Edit · Delete · Visibility · Order',
  },
  {
    title: 'Resume',
    description: 'Upload a PDF resume, activate a version, or remove an inactive version.',
    to: '/admin/resume',
    icon: FileText,
    actions: 'Upload · Activate · Delete inactive',
  },
]

const previewRoutes = [
  { title: 'Portfolio', to: '/portfolio' },
  { title: 'Projects', to: '/projects' },
  { title: 'Resume', to: '/resume' },
]

function ModuleCard({ module }) {
  const Icon = module.icon
  return (
    <Card className="flex h-full flex-col">
      <div className="flex items-start gap-3">
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-control bg-accent/10 text-accent">
          <Icon size={19} aria-hidden="true" />
        </span>
        <div className="min-w-0">
          <h3 className="font-semibold">{module.title}</h3>
          <p className="mt-2 text-sm text-muted">{module.description}</p>
        </div>
      </div>
      <Badge className="mt-4 w-fit" tone="neutral">{module.actions}</Badge>
      <Link
        className="mt-auto inline-flex min-h-11 items-center gap-1 pt-4 text-sm font-semibold text-accent hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
        to={module.to}
      >
        Open editor <ArrowUpRight size={15} aria-hidden="true" />
      </Link>
    </Card>
  )
}

export default function PortfolioBuilderPage() {
  return (
    <main>
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm font-medium text-accent">{t('admin.title')}</p>
          <h1 className="page-title mt-1">{t('admin.portfolioBuilder')}</h1>
          <p className="mt-2 max-w-3xl text-sm text-muted">
            Edit portfolio content using the existing API-backed editors. Each module only exposes fields and actions supported by its current contract.
          </p>
        </div>
        <nav aria-label="Public portfolio previews" className="flex flex-wrap gap-2">
          {previewRoutes.map((route) => (
            <Link
              key={route.to}
              to={route.to}
              className="inline-flex min-h-10 items-center gap-1 rounded-control border border-border bg-surface px-3 py-2 text-sm font-medium text-text hover:bg-border/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
            >
              Preview {route.title} <ArrowUpRight size={14} aria-hidden="true" />
            </Link>
          ))}
        </nav>
      </div>

      <section className="mt-7" aria-labelledby="builder-modules-title">
        <h2 id="builder-modules-title" className="mb-4 text-lg font-semibold">Supported portfolio modules</h2>
        <div className="grid gap-4 md:grid-cols-2 2xl:grid-cols-3">
          {modules.map((module) => <ModuleCard key={module.title} module={module} />)}
        </div>
      </section>

      <section className="mt-7 grid gap-4 lg:grid-cols-2" aria-label="Portfolio editor capabilities and limitations">
        <Card>
          <div className="flex items-center gap-2">
            <Link2 size={18} className="text-accent" aria-hidden="true" />
            <h2 className="text-lg font-semibold">Visibility, order & publishing</h2>
          </div>
          <p className="mt-3 text-sm text-muted">
            Visibility and item ordering are available only on resource APIs that define those actions. Project draft/published status is editable in the project editor. The contract does not define a global portfolio-section layout or ordering API.
          </p>
        </Card>
        <Card>
          <h2 className="text-lg font-semibold">Not available in the current API</h2>
          <p className="mt-3 text-sm text-muted">
            Testimonials, services, and custom portfolio sections have no documented data models or endpoints, so they are not editable here. Profile, project, and other supported content can be previewed on the public routes above.
          </p>
          <p className="mt-3 text-sm text-muted">
            Uploads use the existing multipart file/folder API: JPEG, PNG, or WebP images up to 5 MB; PDF files up to 10 MB.
          </p>
        </Card>
      </section>
    </main>
  )
}
