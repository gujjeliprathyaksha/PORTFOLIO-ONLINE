import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { MemoryRouter } from 'react-router-dom'
import PortfolioBuilderPage from '../pages/admin/PortfolioBuilderPage.jsx'

describe('PortfolioBuilderPage', () => {
  it('links supported modules to their existing editors and public previews', () => {
    render(<MemoryRouter><PortfolioBuilderPage /></MemoryRouter>)

    expect(screen.getAllByRole('link', { name: 'Open editor' })).toHaveLength(9)
    expect(screen.getByRole('link', { name: /Preview Portfolio/ })).toHaveAttribute('href', '/portfolio')
    expect(screen.getByRole('link', { name: /Preview Projects/ })).toHaveAttribute('href', '/projects')
    expect(screen.getByRole('link', { name: /Preview Resume/ })).toHaveAttribute('href', '/resume')
    expect(screen.getByText(/have no documented data models or endpoints/i)).toBeInTheDocument()
    expect(screen.getByText(/does not define a global portfolio-section layout or ordering API/i)).toBeInTheDocument()
  })
})
