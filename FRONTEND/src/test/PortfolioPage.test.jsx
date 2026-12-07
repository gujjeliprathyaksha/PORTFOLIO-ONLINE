import { render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const api = vi.hoisted(() => ({
  getPublicProfile: vi.fn(),
  getSkills: vi.fn(),
  getProjects: vi.fn(),
  getActiveResume: vi.fn(),
}))

vi.mock('../services/profile.js', () => ({ getPublicProfile: api.getPublicProfile }))
vi.mock('../services/skills.js', () => ({ getSkills: api.getSkills }))
vi.mock('../services/projects.js', () => ({ getProjects: api.getProjects }))
vi.mock('../services/resumes.js', () => ({ getActiveResume: api.getActiveResume }))
vi.mock('../context/LanguageContext.jsx', () => ({
  useLanguage: () => ({
    lang: 'en',
    l: (value) => (typeof value === 'string' ? value : value?.en || ''),
  }),
}))
vi.mock('../context/SettingsContext.jsx', () => ({ useSettings: () => ({ settings: null }) }))
vi.mock('../components/Seo.jsx', () => ({ default: () => null }))
vi.mock('../components/public/EducationSection.jsx', () => ({ default: () => <section id="education">Education</section> }))
vi.mock('../components/public/ExperienceSection.jsx', () => ({ default: () => <section id="experience">Experience</section> }))
vi.mock('../components/public/CertificatesSection.jsx', () => ({ default: () => <section id="certificates">Certificates</section> }))
vi.mock('../components/public/AchievementsSection.jsx', () => ({ default: () => <section id="achievements">Achievements</section> }))
vi.mock('../components/public/JourneySection.jsx', () => ({ default: () => <section id="journey">Journey</section> }))
vi.mock('../components/public/ContactSection.jsx', () => ({ default: () => <section id="contact">Contact</section> }))
vi.mock('../components/github/GithubSection.jsx', () => ({ default: () => null }))

import PortfolioPage from '../pages/PortfolioPage.jsx'

describe('PortfolioPage redesign', () => {
  beforeEach(() => {
    api.getPublicProfile.mockReset().mockResolvedValue({
      data: {
        fullName: 'Ada Example',
        headline: { en: 'Full-stack developer' },
        introduction: { en: 'I build thoughtful web products.' },
        summary: { en: 'Focused on useful, accessible software.' },
        location: 'Remote',
        socialLinks: [{ platform: 'github', url: 'https://github.com/ada-example', label: 'GitHub' }],
      },
    })
    api.getSkills.mockReset().mockResolvedValue({
      data: [{ id: 'skill-react', name: 'React', category: 'frontend', status: 'learning', level: 75, icon: 'code' }],
    })
    api.getProjects.mockReset().mockResolvedValue({
      data: [{
        id: 'project-real',
        title: 'Published portfolio project',
        shortDescription: 'A project record returned from the public API.',
        status: 'published',
        isVisible: true,
        isFeatured: true,
        slug: 'published-project',
        techStack: ['React'],
        githubUrl: 'https://github.com/ada-example/project',
        liveUrl: 'https://project.example.test',
      }],
    })
    api.getActiveResume.mockReset().mockResolvedValue({ data: { url: 'https://files.example.test/resume.pdf' } })
  })

  it('renders profile, project, skill, and resume actions from real API data', async () => {
    render(<MemoryRouter><PortfolioPage /></MemoryRouter>)

    expect(await screen.findByText('Welcome to my Portfolio')).toBeInTheDocument()
    expect(screen.getAllByText('I build thoughtful web products.').length).toBeGreaterThan(0)
    expect(screen.getByText('Ada Example')).toBeInTheDocument()
    expect(screen.getByText('Published portfolio project')).toBeInTheDocument()
    expect(screen.getAllByText('React').length).toBeGreaterThan(0)
    expect(screen.getAllByRole('link', { name: /download resume/i })).toHaveLength(2)
    expect(screen.getByRole('link', { name: /view project/i })).toHaveAttribute('href', '/projects/published-project')
    expect(screen.getByRole('link', { name: 'Published portfolio project GitHub' })).toHaveAttribute('href', 'https://github.com/ada-example/project')
    expect(screen.getAllByRole('link', { name: 'GitHub' }).every((link) => link.getAttribute('href') === 'https://github.com/ada-example')).toBe(true)
  })

  it('shows only published projects and skills actually returned by the API', async () => {
    api.getProjects.mockResolvedValue({
      data: [
        { id: 'public', title: 'Published project', status: 'published', isVisible: true, isFeatured: true, techStack: [] },
        { id: 'private', title: 'Unpublished project', status: 'draft', isVisible: true, isFeatured: true, techStack: [] },
      ],
    })

    render(<MemoryRouter><PortfolioPage /></MemoryRouter>)

    await screen.findByText('Published project')
    const projects = document.getElementById('projects')
    expect(within(projects).getByText('Published project')).toBeInTheDocument()
    expect(within(projects).queryByText('Unpublished project')).not.toBeInTheDocument()
    expect(screen.queryByText('JavaScript')).not.toBeInTheDocument()
    expect(screen.queryByText('Node.js')).not.toBeInTheDocument()
  })
})
