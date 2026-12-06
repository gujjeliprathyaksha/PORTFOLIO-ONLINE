import { act, render, screen } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { io } from 'socket.io-client'

const socketMock = vi.hoisted(() => {
  const handlers = {}
  return {
    handlers,
    on: vi.fn((event, handler) => { handlers[event] = handler }),
    off: vi.fn((event, handler) => {
      if (handlers[event] === handler) delete handlers[event]
    }),
    disconnect: vi.fn(),
    connect: vi.fn(),
  }
})

vi.mock('socket.io-client', () => ({
  io: vi.fn(() => socketMock),
}))

let authValue
vi.mock('../context/AuthContext.jsx', () => ({
  useAuth: () => authValue,
}))

vi.mock('../services/notifications.js', () => ({
  getNotifications: vi.fn(() => Promise.resolve({ data: [{ id: '1', title: 'Existing notification', body: 'Sample', isRead: false }] })),
  getUnreadNotificationCount: vi.fn(() => Promise.resolve({ data: { count: 1 } })),
}))

vi.mock('../services/auth.js', () => ({
  refreshSession: vi.fn(() => Promise.resolve({ data: { accessToken: 'new-token' } })),
}))

import { SocketProvider, useSocket } from '../context/SocketContext.jsx'

function BadgeProbe() {
  const socket = useSocket()
  return (
    <div>
      <span>{socket.unreadCount}</span>
      <span>{socket.connected ? 'connected' : 'offline'}</span>
    </div>
  )
}

describe('F-8 real-time notifications', () => {
  beforeEach(() => {
    Object.keys(socketMock.handlers).forEach((key) => delete socketMock.handlers[key])
    socketMock.on.mockClear()
    socketMock.off.mockClear()
    socketMock.disconnect.mockClear()
    io.mockClear()
  })

  it('does not create a socket without an authenticated admin', () => {
    authValue = { admin: null, accessToken: null, clearAuth: vi.fn(), logout: vi.fn() }
    render(<SocketProvider><BadgeProbe /></SocketProvider>)
    expect(io).not.toHaveBeenCalled()
  })

  it('updates unread badge on socket event and cleans listeners', () => {
    authValue = { admin: { id: '1' }, accessToken: 'token', clearAuth: vi.fn(), logout: vi.fn() }
    const { unmount } = render(<SocketProvider><BadgeProbe /></SocketProvider>)
    expect(io).toHaveBeenCalledWith(expect.any(String), expect.objectContaining({ auth: { token: 'token' } }))
    act(() => socketMock.handlers['notification:unreadCount']({ count: 4 }))
    expect(screen.getByText('4')).toBeInTheDocument()
    unmount()
    expect(socketMock.off).toHaveBeenCalled()
    expect(socketMock.disconnect).toHaveBeenCalled()
  })
})
