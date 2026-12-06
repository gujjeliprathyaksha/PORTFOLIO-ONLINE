import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const notificationApi = vi.hoisted(() => ({
  getNotifications: vi.fn(),
  markAllNotificationsRead: vi.fn(),
  markNotificationRead: vi.fn(),
}))

const socketState = vi.hoisted(() => ({
  unreadCount: 1,
  setUnreadCount: vi.fn(),
  setNotifications: vi.fn(),
  refreshUnread: vi.fn(),
}))

vi.mock('../services/notifications.js', () => notificationApi)
vi.mock('../context/SocketContext.jsx', () => ({
  useSocket: () => socketState,
}))

import AdminNotificationsPage from '../pages/admin/AdminNotificationsPage.jsx'

const unreadNotification = {
  id: 'notification-1',
  title: 'Portfolio updated',
  body: 'Your public profile was updated.',
  isRead: false,
  createdAt: '2026-12-03T14:00:00Z',
}
const readNotification = { ...unreadNotification, isRead: true }

function renderPage() {
  return render(<MemoryRouter><AdminNotificationsPage /></MemoryRouter>)
}

describe('AdminNotificationsPage', () => {
  beforeEach(() => {
    socketState.unreadCount = 1
    socketState.setUnreadCount.mockClear()
    socketState.setNotifications.mockClear()
    socketState.refreshUnread.mockReset().mockResolvedValue()
    notificationApi.getNotifications.mockReset()
      .mockResolvedValueOnce({ data: [unreadNotification], meta: { page: 1, totalPages: 1 } })
      .mockResolvedValue({ data: [readNotification], meta: { page: 1, totalPages: 1 } })
    notificationApi.markNotificationRead.mockReset().mockResolvedValue({ data: readNotification })
    notificationApi.markAllNotificationsRead.mockReset().mockResolvedValue({ data: null })
  })

  it('marks a notification read only after the API succeeds and refreshes the unread count', async () => {
    renderPage()

    fireEvent.click(await screen.findByRole('button', { name: 'Mark as read' }))
    await waitFor(() => expect(notificationApi.markNotificationRead).toHaveBeenCalledWith('notification-1'))
    expect(await screen.findByText('Read')).toBeInTheDocument()
    expect(socketState.refreshUnread).toHaveBeenCalled()
  })

  it('marks all notifications read and updates the shared unread count', async () => {
    renderPage()

    await screen.findByText('Portfolio updated')
    fireEvent.click(screen.getByRole('button', { name: 'Mark all as read' }))
    await waitFor(() => expect(notificationApi.markAllNotificationsRead).toHaveBeenCalled())
    expect(await screen.findByText('Read')).toBeInTheDocument()
    expect(socketState.setUnreadCount).toHaveBeenCalledWith(0)
    expect(socketState.refreshUnread).toHaveBeenCalled()
  })
})
