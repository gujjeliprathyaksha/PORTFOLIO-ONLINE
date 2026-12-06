import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { MemoryRouter } from 'react-router-dom'

const requests = vi.hoisted(() => ({
  profile: vi.fn(),
  projects: vi.fn(),
  portfolio: vi.fn(),
  analytics: vi.fn(),
  analyticsSeries: vi.fn(),
  activity: vi.fn(),
  notifications: vi.fn(),
}))

vi.mock('../context/AuthContext.jsx', () => ({
  useAuth: () => ({ admin: { name: 'Sample Admin' } }),
}))

vi.mock('../services/profile.js', () => ({
  getAdminProfile: requests.profile,
}))

vi.mock('../services/projects.js', () => ({
  getAdminProjects: requests.projects,
  getProjects: requests.portfolio,
}))

vi.mock('../services/analytics.js', () => ({
  getAnalyticsSummary: requests.analytics,
  getAnalyticsTimeseries: requests.analyticsSeries,
}))

vi.mock('recharts', () => ({
  Line: () => null,
  LineChart: ({ children }) => <div>{children}</div>,
  ResponsiveContainer: ({ children }) => <div>{children}</div>,
  Tooltip: () => null,
  XAxis: () => null,
  YAxis: () => null,
}))

vi.mock('../services/activityLogs.js', () => ({
  getActivityLogs: requests.activity,
}))

vi.mock('../services/notifications.js', () => ({
  getNotifications: requests.notifications,
}))

import DashboardPage from '../pages/admin/DashboardPage.jsx'

function renderDashboard() {
  return render(<MemoryRouter><DashboardPage /></MemoryRouter>)
}

function resolveDefaultRequests() {
  requests.profile.mockResolvedValue({
    data: {
      fullName: 'Sample Admin',
      headline: { en: 'Product engineer' },
      summary: { en: 'Builds accessible products' },
      location: 'Sample City',
      email: 'admin@example.com',
    },
  })
  requests.projects.mockResolvedValue({
    data: [{ id: 'draft-1', title: 'Draft project', status: 'draft', isVisible: false }],
    meta: { total: 3 },
  })
  requests.portfolio.mockResolvedValue({
    data: [{ id: 'project-1', title: 'Published project', slug: 'published-project' }],
    meta: { total: 2 },
  })
  requests.analytics.mockResolvedValue({
    data: { page_view: 67, project_view: 24, resume_download: 6 },
  })
  requests.analyticsSeries.mockResolvedValue({
    data: [{ date: '2026-12-01', count: 4 }, { date: '2026-12-02', count: 6 }],
  })
  requests.activity.mockResolvedValue({
    data: [{ id: 'activity-1', actorName: 'Sample Admin', action: 'profile.update', targetName: 'Profile', createdAt: '2026-12-03T14:00:00Z' }],
  })
  requests.notifications.mockResolvedValue({
    data: [{ id: 'notification-1', title: 'Profile updated', body: 'Your changes were saved.', createdAt: '2026-12-03T14:00:00Z' }],
  })
}

describe('DashboardPage', () => {
  beforeEach(() => {
    Object.values(requests).forEach((request) => request.mockReset())
    resolveDefaultRequests()
  })

  it('renders dashboard summaries from the existing API services', async () => {
    renderDashboard()

    expect(await screen.findByText('5 of 5 profile essentials are filled in.')).toBeInTheDocument()
    expect(screen.getByText('Published project')).toBeInTheDocument()
    expect(screen.getByText('Draft project')).toBeInTheDocument()
    expect(screen.getByText('67', { selector: 'dd' })).toBeInTheDocument()
    expect(screen.getByText('67', { selector: 'p' })).toBeInTheDocument()
    expect(screen.getByText('profile.update · Profile')).toBeInTheDocument()
    expect(screen.getByText('Your changes were saved.')).toBeInTheDocument()
    expect(requests.analytics).toHaveBeenCalledWith(expect.any(String), expect.any(String))
    expect(await screen.findByRole('group', { name: 'Page views over time chart' })).toBeInTheDocument()
    fireEvent.click(screen.getByText('View chart data as a table'))
    expect(screen.getByRole('table', { name: 'Page views returned for the last 30 days' })).toBeInTheDocument()
  })

  it('shows empty states instead of fabricated metrics and explains unsupported dashboard data', async () => {
    requests.profile.mockResolvedValue({ data: {} })
    requests.projects.mockResolvedValue({ data: [], meta: { total: 0 } })
    requests.portfolio.mockResolvedValue({ data: [], meta: { total: 0 } })
    requests.analytics.mockResolvedValue({ data: {} })
    requests.analyticsSeries.mockResolvedValue({ data: [] })
    requests.activity.mockResolvedValue({ data: [] })
    requests.notifications.mockResolvedValue({ data: [] })
    renderDashboard()

    expect(await screen.findByText('No analytics summary available')).toBeInTheDocument()
    expect(screen.getByText('No public projects found')).toBeInTheDocument()
    expect(screen.getByText('No recent activity')).toBeInTheDocument()
    expect(screen.getByText(/does not expose a dashboard suggestions feed/i)).toBeInTheDocument()
    expect(screen.getByText(/no sync-status endpoint/i)).toBeInTheDocument()
    expect(screen.queryByText('0', { selector: 'dd' })).not.toBeInTheDocument()
  })

  it('renders array-shaped analytics summaries returned by the API', async () => {
    requests.analytics.mockResolvedValue({
      data: [
        { type: 'page_view', count: 12 },
        { metric: 'project_view', value: 3 },
      ],
    })
    requests.analyticsSeries.mockResolvedValue({ data: [] })
    renderDashboard()

    expect(await screen.findByText('12', { selector: 'dd' })).toBeInTheDocument()
    expect(screen.getByText('Project views', { selector: 'dt' })).toBeInTheDocument()
    expect(screen.getByText('3', { selector: 'dd' })).toBeInTheDocument()
  })

  it('shows permission errors and retries the failed panel', async () => {
    requests.activity
      .mockRejectedValueOnce({
        response: { status: 403, data: { success: false, code: 'FORBIDDEN', message: 'Forbidden' } },
      })
      .mockResolvedValueOnce({
        data: [{ id: 'activity-2', actorName: 'Sample Admin', action: 'project.create', targetName: 'Project' }],
      })
    renderDashboard()

    const permissionMessage = await screen.findByText('You do not have permission to view this information.')
    expect(permissionMessage).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Retry' }))

    expect(await screen.findByText('project.create · Project')).toBeInTheDocument()
    await waitFor(() => expect(requests.activity).toHaveBeenCalledTimes(2))
  })
})
