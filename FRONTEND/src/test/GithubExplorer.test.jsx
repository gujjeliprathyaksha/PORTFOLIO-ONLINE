import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import GithubExplorer from '../components/github/GithubExplorer.jsx'
import { getGithubProfile, getGithubRepos } from '../services/github.js'

vi.mock('../services/github.js', () => ({
  getGithubProfile: vi.fn(),
  getGithubRepos: vi.fn(),
}))

const profile = {
  name: 'Sample Developer',
  avatarUrl: 'https://github.com/avatar.png',
  followers: 42,
  publicRepos: 2,
}

const repositories = [
  {
    id: 'repo-1',
    name: 'sample-dashboard',
    description: 'Analytics dashboard',
    language: 'JavaScript',
    stars: 18,
    forks: 4,
    updatedAt: '2026-01-15',
    url: 'https://github.com/sample/dashboard',
  },
  {
    id: 'repo-2',
    name: 'sample-portfolio',
    description: 'Personal portfolio',
    language: 'TypeScript',
    stars: 12,
    forks: 2,
    updatedAt: '2026-02-10',
    url: 'https://github.com/sample/portfolio',
  },
]

function apiError(status, code, message) {
  return {
    response: {
      status,
      data: { success: false, code, message },
    },
  }
}

describe('GitHub public explorer', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    getGithubProfile.mockResolvedValue({ data: profile })
    getGithubRepos.mockResolvedValue({ data: repositories })
  })

  it('loads public data, filters repositories, and shows selected metadata without refetching', async () => {
    const user = userEvent.setup()
    render(<GithubExplorer enabled username="sample" showIntegrationLimits />)

    expect(await screen.findByText('Sample Developer')).toBeInTheDocument()
    expect(screen.getByText('Public GitHub data available')).toBeInTheDocument()
    expect(screen.getByText('Read only')).toBeInTheDocument()
    expect(screen.getByText(/OAuth connection, repository import/)).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: /sample-dashboard/ }))
    expect(screen.getByRole('heading', { name: 'sample-dashboard' })).toBeInTheDocument()
    expect(screen.getByText('Updated on GitHub')).toBeInTheDocument()
    expect(getGithubProfile).toHaveBeenCalledTimes(1)
    expect(getGithubRepos).toHaveBeenCalledTimes(1)

    fireEvent.change(screen.getByRole('textbox', { name: 'Search public repositories' }), {
      target: { value: 'portfolio' },
    })
    expect(screen.getByRole('button', { name: /sample-portfolio/ })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /sample-dashboard/ })).not.toBeInTheDocument()
  })

  it('refreshes both documented reads when requested', async () => {
    const user = userEvent.setup()
    render(<GithubExplorer enabled username="sample" />)
    await screen.findByText('Sample Developer')

    await user.click(screen.getByRole('button', { name: 'Refresh' }))

    await waitFor(() => {
      expect(getGithubProfile).toHaveBeenCalledTimes(2)
      expect(getGithubRepos).toHaveBeenCalledTimes(2)
    })
  })

  it('shows a rate-limit error and allows retry', async () => {
    const user = userEvent.setup()
    getGithubRepos.mockRejectedValueOnce(apiError(429, 'RATE_LIMITED', 'Rate limited'))
    render(<GithubExplorer enabled username="sample" />)

    expect(await screen.findByText('GitHub requests are rate-limited right now. Try again later.')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Retry' }))
    expect(await screen.findByText('Public GitHub data available')).toBeInTheDocument()
    expect(getGithubRepos).toHaveBeenCalledTimes(2)
  })

  it('shows a provider-unavailable error without hiding successfully loaded repositories', async () => {
    getGithubProfile.mockRejectedValueOnce(apiError(503, 'GITHUB_UNAVAILABLE', 'Provider unavailable'))
    render(<GithubExplorer enabled username="sample" />)

    expect(await screen.findAllByText('GitHub information is temporarily unavailable')).toHaveLength(2)
    expect(screen.getByRole('button', { name: /sample-dashboard/ })).toBeInTheDocument()
    expect(screen.getByText('Read only')).toBeInTheDocument()
  })

  it('shows an empty state when the API returns no public repositories', async () => {
    getGithubRepos.mockResolvedValue({ data: [] })
    render(<GithubExplorer enabled username="sample" />)

    expect(await screen.findByText('No public repositories were returned')).toBeInTheDocument()
  })

  it('does not request endpoints when disabled', () => {
    render(<GithubExplorer enabled={false} username="sample" />)
    expect(getGithubProfile).not.toHaveBeenCalled()
    expect(getGithubRepos).not.toHaveBeenCalled()
  })
})
