import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import WelcomePage from '../pages/WelcomePage.jsx'

function renderLandingPage() {
  return render(<MemoryRouter><WelcomePage /></MemoryRouter>)
}

describe('WelcomePage', () => {
  it('presents the portfolio value proposition and links only to supported entry routes', () => {
    renderLandingPage()

    expect(screen.getByRole('heading', { name: /make your work easy to explore/i })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /get started/i })).toHaveAttribute('href', '/admin/login')
    expect(screen.getAllByRole('link', { name: /explore the portfolio/i }).every((link) => link.getAttribute('href') === '/portfolio')).toBe(true)
    expect(screen.getByRole('link', { name: /explore career guidance/i })).toHaveAttribute('href', '/career-guidance')
  })

  it('explains unavailable directory and account features without inventing pricing', () => {
    renderLandingPage()

    expect(screen.getByText(/there is no public registration flow/i)).toBeInTheDocument()
    expect(screen.getByText(/does not currently provide a developer directory/i)).toBeInTheDocument()
    expect(screen.queryByRole('heading', { name: /pricing/i })).not.toBeInTheDocument()
  })

  it('makes each landing feature card navigate to its supported page or portfolio section', () => {
    renderLandingPage()

    expect(screen.getByRole('link', { name: /a clear profile.*view profile/i })).toHaveAttribute('href', '/portfolio#about')
    expect(screen.getByRole('link', { name: /projects with context.*browse projects/i })).toHaveAttribute('href', '/projects')
    expect(screen.getByRole('link', { name: /resume options.*open resume/i })).toHaveAttribute('href', '/resume')
    expect(screen.getByRole('link', { name: /writing and updates.*read articles/i })).toHaveAttribute('href', '/blog')
    expect(screen.getByRole('link', { name: /a direct contact path.*contact/i })).toHaveAttribute('href', '/portfolio#contact')
    expect(screen.getByRole('link', { name: /career details that matter.*explore experience/i })).toHaveAttribute('href', '/portfolio#experience')
  })
})
