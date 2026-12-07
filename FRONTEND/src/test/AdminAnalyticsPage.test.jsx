import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const analyticsApi = vi.hoisted(() => ({
  getAnalyticsSummary: vi.fn(),
  getAnalyticsTimeseries: vi.fn(),
}))

vi.mock('../services/analytics.js', () => analyticsApi)

vi.mock('recharts', () => ({
  Line: () => null,
  LineChart: ({ children }) => <div>{children}</div>,
  ResponsiveContainer: ({ children }) => <div>{children}</div>,
  Tooltip: () => null,
  XAxis: () => null,
  YAxis: () => null,
}))

import AdminAnalyticsPage from '../pages/admin/AdminAnalyticsPage.jsx'

function renderPage() {
  return render(<AdminAnalyticsPage />)
}

describe('AdminAnalyticsPage', () => {
  beforeEach(() => {
    analyticsApi.getAnalyticsSummary.mockReset().mockResolvedValue({
      data: {
        page_view: 40,
        project_view: 7,
        topProjects: [{ slug: 'sample-project', count: 5 }],
      },
    })
    analyticsApi.getAnalyticsTimeseries.mockReset().mockResolvedValue({
      data: [{ date: '2026-12-01', count: 4 }, { date: '2026-12-02', count: 6 }],
    })
  })

  it('renders only API-provided aggregates and provides a table alternative to the chart', async () => {
    renderPage()

    expect(await screen.findByText('40')).toBeInTheDocument()
    expect(screen.getByText('7')).toBeInTheDocument()
    expect(screen.getByText('sample-project')).toBeInTheDocument()
    expect(screen.getByText(/Referral summaries are not exposed/)).toBeInTheDocument()
    expect(screen.getByRole('group', { name: 'Page views chart' })).toBeInTheDocument()

    fireEvent.click(screen.getByText('View chart data as a table'))
    expect(screen.getByRole('table')).toBeInTheDocument()
    expect(screen.getAllByRole('row')).toHaveLength(3)
  })

  it('requests the selected metric and rejects an invalid date range', async () => {
    renderPage()
    await screen.findByText('40')

    fireEvent.change(screen.getByLabelText('Metric'), { target: { value: 'project_view' } })
    fireEvent.click(screen.getByRole('button', { name: 'Apply' }))
    await waitFor(() => expect(analyticsApi.getAnalyticsTimeseries).toHaveBeenLastCalledWith(
      expect.any(String),
      expect.any(String),
      'project_view',
      'day',
    ))
    await screen.findByText('Project views over time')
    analyticsApi.getAnalyticsSummary.mockClear()
    fireEvent.change(screen.getByLabelText('From'), { target: { value: '2026-12-10' } })
    fireEvent.change(screen.getByLabelText('To'), { target: { value: '2026-12-01' } })
    fireEvent.click(screen.getByRole('button', { name: 'Apply' }))

    expect(screen.getByRole('alert')).toHaveTextContent('start date must be on or before the end date')
    expect(analyticsApi.getAnalyticsSummary).not.toHaveBeenCalled()
  })
})
