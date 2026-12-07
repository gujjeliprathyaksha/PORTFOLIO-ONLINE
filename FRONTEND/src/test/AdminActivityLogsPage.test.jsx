import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const activityApi = vi.hoisted(() => ({
  getActivityLogs: vi.fn(),
}))

vi.mock('../services/activityLogs.js', () => activityApi)

import AdminActivityLogsPage from '../pages/admin/AdminActivityLogsPage.jsx'

describe('AdminActivityLogsPage', () => {
  beforeEach(() => {
    activityApi.getActivityLogs.mockReset().mockResolvedValue({
      data: [{
        id: 'activity-1',
        actorName: 'Sample Admin',
        action: 'project.update',
        targetName: 'Portfolio site',
        createdAt: '2026-12-03T14:00:00Z',
      }],
      meta: { page: 1, totalPages: 1 },
    })
  })

  it('renders API activity as a semantic timeline', async () => {
    const { container } = render(<AdminActivityLogsPage />)

    expect(await screen.findByRole('list', { name: 'Activity timeline' })).toBeInTheDocument()
    expect(screen.getByText('Updated project')).toBeInTheDocument()
    expect(screen.getByRole('listitem')).toHaveTextContent('Sample Admin')
    expect(screen.getByRole('listitem')).toHaveTextContent('Portfolio site')
    expect(container.querySelector('time')).toHaveAttribute('dateTime', '2026-12-03T14:00:00Z')
  })

  it('shows retry after a load error', async () => {
    activityApi.getActivityLogs
      .mockRejectedValueOnce(new Error('Service unavailable'))
      .mockResolvedValueOnce({ data: [], meta: null })
    render(<AdminActivityLogsPage />)

    expect(await screen.findByRole('alert')).toHaveTextContent('Service unavailable')
    fireEvent.click(screen.getByRole('button', { name: 'Retry' }))
    await waitFor(() => expect(screen.getByText('No activity for the selected filters')).toBeInTheDocument())
  })
})
