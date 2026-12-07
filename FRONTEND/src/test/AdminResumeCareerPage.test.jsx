import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const careerData = vi.hoisted(() => ({
  getAdminCareer: vi.fn(),
  getAdminResumes: vi.fn(),
  getAdminSkills: vi.fn(),
}))

vi.mock('../services/career.js', () => ({ getAdminCareer: careerData.getAdminCareer }))
vi.mock('../services/resumes.js', () => ({ getAdminResumes: careerData.getAdminResumes }))
vi.mock('../services/skills.js', () => ({ getAdminSkills: careerData.getAdminSkills }))
vi.mock('../context/LanguageContext.jsx', () => ({
  useLanguage: () => ({ l: (value) => typeof value === 'string' ? value : value?.en || '' }),
}))

import AdminResumeCareerPage from '../pages/admin/AdminResumeCareerPage.jsx'

function renderDashboard() {
  return render(<MemoryRouter><AdminResumeCareerPage /></MemoryRouter>)
}

describe('AdminResumeCareerPage', () => {
  beforeEach(() => {
    careerData.getAdminResumes.mockReset()
    careerData.getAdminCareer.mockReset()
    careerData.getAdminSkills.mockReset()
    careerData.getAdminResumes.mockResolvedValue({
      data: [{ id: 'resume-1', title: 'Reviewed resume', versionLabel: 'v2', isActive: true }],
    })
    careerData.getAdminCareer.mockResolvedValue({
      data: [
        { id: 'learning-1', type: 'currently_learning', title: { en: 'Build a roadmap' }, progress: 35 },
        { id: 'goal-1', type: 'upcoming_goal', title: { en: 'Publish a portfolio' }, targetDate: '2026-03-08T00:00:00.000Z' },
      ],
    })
    careerData.getAdminSkills.mockResolvedValue({
      data: [{ id: 'skill-1', name: 'React', level: 76, status: 'using', levelLabel: 'Proficient' }],
    })
  })

  it('summarizes only real resume, milestone, and skill data', async () => {
    renderDashboard()

    expect(await screen.findByText('Reviewed resume')).toBeInTheDocument()
    expect(screen.getByText('1 uploaded version')).toBeInTheDocument()
    expect(screen.getByRole('progressbar', { name: 'Build a roadmap — 35%' })).toHaveAttribute('aria-valuenow', '35')
    expect(screen.getByRole('progressbar', { name: 'React — 76%' })).toHaveAttribute('aria-valuenow', '76')
    expect(screen.getByText('2026-03-08')).toHaveAttribute('datetime', '2026-03-08')
    expect(screen.getByText(/does not define application records or statuses, interview scheduling/)).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /Preview or generate PDF/ })).toHaveAttribute('href', '/resume')
  })

  it('shows an endpoint error and retries that section without hiding other data', async () => {
    careerData.getAdminSkills
      .mockRejectedValueOnce(new Error('Skills are temporarily unavailable'))
      .mockResolvedValueOnce({ data: [{ id: 'skill-1', name: 'React', level: 76, status: 'using' }] })
    renderDashboard()

    expect(await screen.findByText('Skills are temporarily unavailable')).toBeInTheDocument()
    expect(screen.getByText('Reviewed resume')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Retry' }))

    await waitFor(() => expect(careerData.getAdminSkills).toHaveBeenCalledTimes(2))
    expect(await screen.findByRole('progressbar', { name: 'React — 76%' })).toBeInTheDocument()
  })
})
