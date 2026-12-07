import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const api = vi.hoisted(() => ({
  getPublicProfile: vi.fn(),
  getSkills: vi.fn(),
}))

vi.mock('../services/profile.js', () => ({ getPublicProfile: api.getPublicProfile }))
vi.mock('../services/skills.js', () => ({ getSkills: api.getSkills }))
vi.mock('../context/LanguageContext.jsx', () => ({
  useLanguage: () => ({
    lang: 'en',
    l: (value) => (typeof value === 'string' ? value : value?.en || ''),
  }),
}))
vi.mock('../components/public/AchievementsSection.jsx', () => ({ default: () => null }))
vi.mock('../components/public/CertificatesSection.jsx', () => ({ default: () => null }))
vi.mock('../components/public/ContactSection.jsx', () => ({ default: () => null }))
vi.mock('../components/public/EducationSection.jsx', () => ({ default: () => null }))
vi.mock('../components/public/ExperienceSection.jsx', () => ({ default: () => null }))
vi.mock('../components/public/JourneySection.jsx', () => ({ default: () => null }))
vi.mock('../components/public/SocialLinks.jsx', () => ({ default: () => null }))

import PublicPortfolioSectionPage from '../pages/PublicPortfolioSectionPage.jsx'

function renderSection(section) {
  return render(<MemoryRouter><PublicPortfolioSectionPage section={section} /></MemoryRouter>)
}

describe('PublicPortfolioSectionPage', () => {
  beforeEach(() => {
    api.getPublicProfile.mockReset().mockResolvedValue({
      data: {
        fullName: 'Ada Example',
        headline: { en: 'Product engineer' },
        introduction: { en: 'I build accessible products.' },
        careerObjective: { en: 'Make useful software.' },
      },
    })
    api.getSkills.mockReset().mockResolvedValue({
      data: [
        { id: 'react', name: 'React', category: 'frontend', status: 'using', level: 80 },
        { id: 'typescript', name: 'TypeScript', category: 'programming', status: 'learning' },
      ],
    })
  })

  it('loads public profile details for the separate about page', async () => {
    renderSection('about')

    expect(await screen.findByRole('heading', { name: 'A little about the person behind the work' })).toBeInTheDocument()
    expect(screen.getByText('Ada Example')).toBeInTheDocument()
    expect(screen.getByText('I build accessible products.')).toBeInTheDocument()
    expect(screen.getByText('Make useful software.')).toBeInTheDocument()
  })

  it('shows proficiency indicators only for skills with returned proficiency values', async () => {
    renderSection('skills')

    expect(await screen.findByText('React')).toBeInTheDocument()
    expect(screen.getByRole('progressbar', { name: 'React proficiency' })).toHaveAttribute('aria-valuenow', '80')
    fireEvent.click(screen.getByRole('tab', { name: 'Programming languages' }))
    expect(screen.getByText('TypeScript')).toBeInTheDocument()
    expect(screen.queryByRole('progressbar', { name: 'TypeScript proficiency' })).not.toBeInTheDocument()
  })
})
