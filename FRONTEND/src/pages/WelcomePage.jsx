import {
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  Bot,
  BriefcaseBusiness,
  FileText,
  FolderKanban,
  GraduationCap,
  MessageSquareText,
  Sparkles,
  UserRound,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import { Card } from '../components/ui/UI.jsx'

const features = [
  {
    icon: UserRound,
    title: 'A clear profile',
    description: 'Bring your introduction, skills, education, experience, and milestones into one public portfolio.',
    to: '/portfolio#about',
    action: 'View profile',
  },
  {
    icon: FolderKanban,
    title: 'Projects with context',
    description: 'Showcase projects with descriptions, technologies, screenshots, links, and project detail pages.',
    to: '/projects',
    action: 'Browse projects',
  },
  {
    icon: FileText,
    title: 'Resume options',
    description: 'Share an active uploaded resume or generate a resume preview using the available templates.',
    to: '/resume',
    action: 'Open resume',
  },
  {
    icon: BookOpen,
    title: 'Writing and updates',
    description: 'Publish portfolio articles and keep visitors informed about your work and learning journey.',
    to: '/blog',
    action: 'Read articles',
  },
  {
    icon: BriefcaseBusiness,
    title: 'A direct contact path',
    description: 'Let visitors send contact, recruiter, or collaboration enquiries through the portfolio.',
    to: '/portfolio#contact',
    action: 'Contact',
  },
  {
    icon: GraduationCap,
    title: 'Career details that matter',
    description: 'Present experience, achievements, certificates, and education alongside your projects.',
    to: '/portfolio#experience',
    action: 'Explore experience',
  },
]

const questions = [
  {
    question: 'What can I manage?',
    answer: 'The admin workspace includes profile information, skills, projects, education, experience, certificates, achievements, career milestones, resumes, and blog content.',
  },
  {
    question: 'Can I create an account from this page?',
    answer: 'There is no public registration flow in this application. Use admin sign-in if an administrator has provided you with access.',
  },
  {
    question: 'What does the AI assistant do?',
    answer: 'When enabled, the portfolio assistant answers questions using the information configured for that portfolio. Project explanations and career guidance are also available in the app. AI responses can be imperfect.',
  },
  {
    question: 'Can visitors browse a developer directory?',
    answer: 'This application has public portfolio and project routes, but it does not currently provide a developer directory or discovery marketplace.',
  },
]

function ActionLink({ children, to, variant = 'primary', className = '' }) {
  const styles = variant === 'primary'
    ? 'bg-accent text-white shadow-lg shadow-indigo-950/20 hover:brightness-110'
    : 'border border-border bg-surface/70 text-text hover:bg-border/40'

  return (
    <Link
      to={to}
      className={`inline-flex min-h-12 items-center justify-center gap-2 rounded-control px-5 py-3 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-background ${styles} ${className}`}
    >
      {children}
    </Link>
  )
}

function PortfolioPreview() {
  return (
    <div className="relative mx-auto w-full max-w-xl" role="group" aria-label="Illustrative portfolio preview">
      <div aria-hidden="true" className="absolute -inset-5 rounded-[2rem] bg-gradient-to-br from-indigo-500/20 via-sky-400/10 to-transparent blur-2xl" />
      <Card className="relative overflow-hidden border-white/10 bg-slate-950/80 p-0 shadow-2xl">
        <div className="flex items-center justify-between border-b border-white/10 px-4 py-3 sm:px-5">
          <div className="flex items-center gap-2" aria-hidden="true">
            <span className="h-2.5 w-2.5 rounded-full bg-rose-400/80" />
            <span className="h-2.5 w-2.5 rounded-full bg-amber-300/80" />
            <span className="h-2.5 w-2.5 rounded-full bg-emerald-300/80" />
          </div>
          <span className="text-xs text-slate-400">Illustrative portfolio preview</span>
          <span className="w-10" aria-hidden="true" />
        </div>
        <div className="grid gap-5 p-5 sm:grid-cols-[0.8fr_1.2fr] sm:p-7">
          <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
            <div className="grid h-12 w-12 place-items-center rounded-2xl bg-indigo-400/15 text-indigo-200">
              <UserRound size={22} aria-hidden="true" />
            </div>
            <p className="mt-4 text-lg font-semibold text-white">Your name</p>
            <p className="mt-1 text-sm text-slate-400">Your role and introduction</p>
            <div className="mt-5 flex flex-wrap gap-2">
              {['Skills', 'Experience', 'Education'].map((item) => (
                <span key={item} className="rounded-full border border-white/10 px-2.5 py-1 text-[11px] text-slate-300">{item}</span>
              ))}
            </div>
          </div>
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-medium uppercase tracking-[0.14em] text-indigo-300">Selected work</p>
                <p className="mt-1 text-lg font-semibold text-white">Projects, in context</p>
              </div>
              <FolderKanban className="text-indigo-300" size={20} aria-hidden="true" />
            </div>
            {['Project overview', 'Case study and technologies'].map((item, index) => (
              <div key={item} className="rounded-xl border border-white/10 bg-white/[0.035] p-3.5">
                <div className={`mb-3 h-16 rounded-lg ${index === 0 ? 'bg-gradient-to-br from-indigo-500/30 to-cyan-400/10' : 'bg-gradient-to-br from-violet-500/25 to-blue-400/10'}`} />
                <p className="text-sm font-medium text-slate-200">{item}</p>
                <p className="mt-1 text-xs text-slate-500">A preview of supported portfolio content</p>
              </div>
            ))}
          </div>
        </div>
        <div className="flex items-center gap-2 border-t border-white/10 px-5 py-3 text-xs text-slate-400">
          <Sparkles size={14} className="text-indigo-300" aria-hidden="true" />
          Example layout only; content comes from the portfolio owner.
        </div>
      </Card>
    </div>
  )
}

export default function WelcomePage() {
  return (
    <main>
      <section className="relative isolate overflow-hidden" aria-labelledby="landing-title">
        <div aria-hidden="true" className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_75%_35%,rgba(99,102,241,0.17),transparent_35rem),radial-gradient(ellipse_at_15%_80%,rgba(56,189,248,0.09),transparent_30rem)]" />
        <div className="page-shell grid items-center gap-12 lg:min-h-[calc(100svh-4rem)] lg:grid-cols-[0.9fr_1.1fr] lg:gap-10">
          <div className="max-w-2xl">
            <p className="eyebrow inline-flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-accent" aria-hidden="true" />
              Portfolio Online
            </p>
            <h1 id="landing-title" className="mt-5 text-4xl font-bold leading-[1.08] tracking-tight sm:text-5xl lg:text-6xl">
              Make your work <span className="text-accent">easy to explore.</span>
            </h1>
            <p className="mt-6 max-w-xl text-lg leading-8 text-muted">
              Bring your profile, projects, experience, and resume together in a thoughtful public portfolio—with an admin workspace to keep it current.
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <ActionLink to="/admin/login">
                Get started <ArrowRight size={17} aria-hidden="true" />
              </ActionLink>
              <ActionLink to="/portfolio" variant="secondary">
                Explore the portfolio <ArrowUpRight size={17} aria-hidden="true" />
              </ActionLink>
            </div>
            <p className="mt-4 text-xs leading-5 text-muted">
              Get started opens admin sign-in. Public account registration is not available.
            </p>
          </div>
          <PortfolioPreview />
        </div>
      </section>

      <section id="value" className="border-y border-border/70 bg-surface/35" aria-labelledby="value-title">
        <div className="page-shell grid gap-8 md:grid-cols-[0.8fr_1.2fr] md:items-center">
          <div>
            <p className="eyebrow">One connected story</p>
            <h2 id="value-title" className="mt-3 text-3xl font-bold tracking-tight sm:text-4xl">More than a list of links.</h2>
          </div>
          <p className="max-w-3xl text-base leading-7 text-muted sm:text-lg">
            Give visitors a clear path from who you are to what you have built. A public portfolio can bring your background, selected work, career details, and ways to get in touch into one experience.
          </p>
        </div>
      </section>

      <section id="features" className="page-shell scroll-mt-24" aria-labelledby="features-title">
        <div className="max-w-2xl">
          <p className="eyebrow">The portfolio essentials</p>
          <h2 id="features-title" className="mt-3 text-3xl font-bold tracking-tight sm:text-4xl">A useful home for the work behind your next opportunity.</h2>
          <p className="mt-4 leading-7 text-muted">Build the story around your work with sections that are already supported by the portfolio and admin workspace.</p>
        </div>
        <div className="mt-9 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {features.map(({ icon: Icon, title, description, to, action }) => (
            <Link
              key={title}
              to={to}
              className="group block rounded-card focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-background"
            >
              <Card className="h-full p-5 transition-colors group-hover:border-accent/50 sm:p-6">
                <div className="grid h-11 w-11 place-items-center rounded-control bg-accent/10 text-accent">
                  <Icon size={21} aria-hidden="true" />
                </div>
                <h3 className="mt-5 text-lg font-semibold">{title}</h3>
                <p className="mt-2 text-sm leading-6 text-muted">{description}</p>
                <span className="mt-4 inline-flex min-h-11 items-center gap-1 text-sm font-semibold text-accent">
                  {action}<ArrowUpRight size={16} aria-hidden="true" />
                </span>
              </Card>
            </Link>
          ))}
        </div>
      </section>

      <section id="ai-capabilities" className="scroll-mt-24 border-y border-border/70 bg-surface/35" aria-labelledby="ai-title">
        <div className="page-shell grid items-center gap-9 lg:grid-cols-[1fr_0.9fr]">
          <div>
            <p className="eyebrow inline-flex items-center gap-2"><Sparkles size={15} aria-hidden="true" /> AI, where enabled</p>
            <h2 id="ai-title" className="mt-3 text-3xl font-bold tracking-tight sm:text-4xl">Help people get more from your portfolio.</h2>
            <p className="mt-4 max-w-xl leading-7 text-muted">
              The app includes a portfolio Q&amp;A assistant, project explanations, and career guidance. The portfolio assistant can be enabled in settings; AI responses may be imperfect.
            </p>
            <div className="mt-6 flex flex-wrap gap-2">
              {['Portfolio questions', 'Project explanations', 'Career guidance'].map((item) => (
                <span key={item} className="rounded-full border border-border bg-surface px-3 py-1.5 text-xs font-medium text-muted">{item}</span>
              ))}
            </div>
            <ActionLink className="mt-7" to="/career-guidance" variant="secondary">
              Explore career guidance <ArrowUpRight size={16} aria-hidden="true" />
            </ActionLink>
          </div>
          <Card className="relative overflow-hidden p-5 sm:p-7">
            <div className="absolute right-0 top-0 h-40 w-40 rounded-full bg-accent/10 blur-3xl" aria-hidden="true" />
            <div className="relative flex items-center gap-3">
              <div className="grid h-10 w-10 place-items-center rounded-xl bg-accent/15 text-accent"><Bot size={20} aria-hidden="true" /></div>
              <div><p className="font-semibold">Portfolio assistant</p><p className="text-xs text-muted">Illustrative example</p></div>
            </div>
            <div className="relative mt-6 space-y-3 text-sm">
              <p className="ml-auto max-w-[88%] rounded-2xl rounded-br-sm bg-accent/15 p-3.5 text-text">
                What can I learn from this portfolio?
              </p>
              <p className="max-w-[92%] rounded-2xl rounded-bl-sm border border-border bg-background/70 p-3.5 leading-6 text-muted">
                Ask about the projects, skills, and background the portfolio owner has shared.
              </p>
            </div>
            <p className="relative mt-5 flex items-center gap-2 text-xs text-muted"><MessageSquareText size={14} aria-hidden="true" /> Responses depend on configured portfolio information and AI availability.</p>
          </Card>
        </div>
      </section>

      <section id="portfolio-preview" className="page-shell scroll-mt-24" aria-labelledby="preview-title">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div className="max-w-2xl">
            <p className="eyebrow">Made to be explored</p>
            <h2 id="preview-title" className="mt-3 text-3xl font-bold tracking-tight sm:text-4xl">A public portfolio, with room for the details.</h2>
            <p className="mt-4 leading-7 text-muted">Preview the profile and project routes supported by the app. The examples below are layout illustrations, not customer portfolios.</p>
          </div>
          <ActionLink to="/portfolio" variant="secondary" className="self-start sm:self-auto">
            View portfolio <ArrowUpRight size={16} aria-hidden="true" />
          </ActionLink>
        </div>
        <div className="mt-8 grid gap-5 lg:grid-cols-[1.15fr_0.85fr]">
          <Card className="overflow-hidden p-0">
            <div className="border-b border-border bg-background/70 px-5 py-4">
              <p className="text-xs font-semibold uppercase tracking-[0.13em] text-accent">Profile page preview</p>
              <p className="mt-1 text-sm text-muted">A short introduction, followed by work and experience</p>
            </div>
            <div className="grid gap-5 p-5 sm:grid-cols-[0.7fr_1.3fr] sm:p-6">
              <div className="grid min-h-36 place-items-center rounded-2xl bg-gradient-to-br from-indigo-500/20 to-cyan-400/10 text-accent">
                <UserRound size={36} aria-hidden="true" />
              </div>
              <div className="self-center">
                <p className="text-xs font-medium uppercase tracking-wider text-muted">Profile introduction</p>
                <div className="mt-3 h-3 w-4/5 rounded-full bg-border" aria-hidden="true" />
                <div className="mt-2 h-3 w-full rounded-full bg-border/70" aria-hidden="true" />
                <div className="mt-2 h-3 w-3/5 rounded-full bg-border/50" aria-hidden="true" />
                <div className="mt-5 flex flex-wrap gap-2">
                  {['Skills', 'Experience', 'Achievements'].map((item) => (
                    <span key={item} className="rounded-full bg-accent/10 px-2.5 py-1 text-xs text-accent">{item}</span>
                  ))}
                </div>
              </div>
            </div>
          </Card>
          <Card className="flex flex-col justify-between p-5 sm:p-6">
            <div>
              <div className="grid h-11 w-11 place-items-center rounded-control bg-cyan-400/10 text-cyan-300"><FolderKanban size={21} aria-hidden="true" /></div>
              <h3 className="mt-5 text-xl font-semibold">Project detail preview</h3>
              <p className="mt-2 text-sm leading-6 text-muted">Project pages can present a description, technologies, screenshots, links, and case-study information when provided.</p>
            </div>
            <div className="mt-6 rounded-xl border border-border bg-background/60 p-4">
              <div className="h-24 rounded-lg bg-gradient-to-br from-violet-500/20 via-indigo-500/10 to-cyan-400/10" aria-hidden="true" />
              <div className="mt-4 flex items-center justify-between gap-3">
                <div><p className="text-sm font-semibold">Project title</p><p className="mt-1 text-xs text-muted">Description · technologies · links</p></div>
                <ArrowUpRight size={17} className="shrink-0 text-accent" aria-hidden="true" />
              </div>
            </div>
          </Card>
        </div>
      </section>

      <section id="faq" className="scroll-mt-24 border-y border-border/70 bg-surface/35" aria-labelledby="faq-title">
        <div className="page-shell grid gap-8 lg:grid-cols-[0.7fr_1.3fr]">
          <div>
            <p className="eyebrow">A few useful details</p>
            <h2 id="faq-title" className="mt-3 text-3xl font-bold tracking-tight sm:text-4xl">Frequently asked questions</h2>
          </div>
          <div className="space-y-3">
            {questions.map(({ question, answer }) => (
              <details key={question} className="group rounded-card border border-border bg-surface px-4 py-4 open:shadow-panel sm:px-5">
                <summary className="cursor-pointer list-none pr-8 font-semibold marker:hidden focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent">
                  <span>{question}</span>
                  <span aria-hidden="true" className="float-right text-accent transition-transform group-open:rotate-45">+</span>
                </summary>
                <p className="mt-3 max-w-3xl text-sm leading-6 text-muted">{answer}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      <section id="contact" className="page-shell scroll-mt-24" aria-labelledby="contact-title">
        <Card className="relative overflow-hidden p-6 sm:p-10">
          <div aria-hidden="true" className="absolute -right-10 -top-20 h-64 w-64 rounded-full bg-accent/10 blur-3xl" />
          <div className="relative max-w-3xl">
            <p className="eyebrow">Take a closer look</p>
            <h2 id="contact-title" className="mt-3 text-3xl font-bold tracking-tight sm:text-4xl">See how the public portfolio feels.</h2>
            <p className="mt-4 leading-7 text-muted">Explore the portfolio page and its contact section, or sign in to the admin workspace if you already have access.</p>
            <div className="mt-7 flex flex-col gap-3 sm:flex-row">
              <ActionLink to="/portfolio">Explore the portfolio <ArrowRight size={17} aria-hidden="true" /></ActionLink>
              <ActionLink to="/admin/login" variant="secondary">Admin sign in <ArrowUpRight size={17} aria-hidden="true" /></ActionLink>
            </div>
          </div>
        </Card>
      </section>
    </main>
  )
}
