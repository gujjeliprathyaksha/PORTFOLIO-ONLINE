import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { io } from 'socket.io-client'
import toast from 'react-hot-toast'
import { useAuth } from './AuthContext.jsx'
import { getNotifications, getUnreadNotificationCount } from '../services/notifications.js'
import { refreshSession } from '../services/auth.js'
import { setAccessToken as setHttpAccessToken } from '../services/http.js'

const SocketContext = createContext(null)

export function SocketProvider({ children }) {
  const { admin, accessToken, clearAuth, logout } = useAuth()
  const socketRef = useRef(null)
  const pollRef = useRef(null)
  const reconnectAttemptRef = useRef(false)
  const [notifications, setNotifications] = useState([])
  const [unreadCount, setUnreadCount] = useState(0)
  const [connected, setConnected] = useState(false)

  const refreshUnread = useCallback(async () => {
    try {
      const result = await getUnreadNotificationCount()
      setUnreadCount(result.data?.count ?? result.data?.unreadCount ?? result.data ?? 0)
    } catch {
      // Keep the last known count when polling or REST refresh fails.
    }
  }, [])

  const loadLatest = useCallback(async () => {
    try {
      const result = await getNotifications({ page: 1, limit: 5 })
      setNotifications(result.data || [])
    } catch {
      setNotifications([])
    }
  }, [])

  useEffect(() => {
    if (!admin || !accessToken) {
      setNotifications([])
      setUnreadCount(0)
      setConnected(false)
      return
    }

    refreshUnread()
    loadLatest()

    const socketUrl = import.meta.env.VITE_SOCKET_URL || window.location.origin
    const socket = io(socketUrl, {
      auth: { token: accessToken },
      withCredentials: true,
      transports: ['websocket', 'polling'],
    })
    socketRef.current = socket

    const onNotificationNew = (item) => {
      setNotifications((current) => [item, ...current].slice(0, 5))
      setUnreadCount((count) => count + 1)
      const label = item.title || item.body || 'New notification'
      toast(label, {
        ...(item.link ? {
          onClick: () => {
            window.location.assign(item.link)
          },
        } : {}),
      })
    }
    const onUnreadCount = (payload) => {
      setUnreadCount(payload?.count ?? payload?.unreadCount ?? payload ?? 0)
    }
    const onMessageNew = () => {
      window.dispatchEvent(new CustomEvent('message:new'))
    }
    const onConnect = () => {
      setConnected(true)
      reconnectAttemptRef.current = false
      if (pollRef.current) {
        window.clearInterval(pollRef.current)
        pollRef.current = null
      }
    }
    const onDisconnect = () => {
      setConnected(false)
      if (!pollRef.current) {
        pollRef.current = window.setInterval(refreshUnread, 60000)
      }
    }
    const onConnectError = async (error) => {
      setConnected(false)
      if (error?.data?.code === 'TOKEN_EXPIRED' && !reconnectAttemptRef.current) {
        reconnectAttemptRef.current = true
        try {
          const refreshed = await refreshSession()
          setHttpAccessToken(refreshed.data.accessToken)
          socket.auth = { token: refreshed.data.accessToken }
          socket.connect()
        } catch {
          await logout()
        }
      }
      if (!pollRef.current) pollRef.current = window.setInterval(refreshUnread, 60000)
    }

    socket.on('connect', onConnect)
    socket.on('disconnect', onDisconnect)
    socket.on('connect_error', onConnectError)
    socket.on('notification:new', onNotificationNew)
    socket.on('notification:unreadCount', onUnreadCount)
    socket.on('message:new', onMessageNew)

    return () => {
      socket.off('connect', onConnect)
      socket.off('disconnect', onDisconnect)
      socket.off('connect_error', onConnectError)
      socket.off('notification:new', onNotificationNew)
      socket.off('notification:unreadCount', onUnreadCount)
      socket.off('message:new', onMessageNew)
      socket.disconnect()
      socketRef.current = null
      if (pollRef.current) {
        window.clearInterval(pollRef.current)
        pollRef.current = null
      }
    }
  }, [admin, accessToken, clearAuth, logout, refreshUnread, loadLatest])

  useEffect(() => {
    if (!admin) {
      if (socketRef.current) socketRef.current.disconnect()
    }
  }, [admin])

  const value = useMemo(() => ({
    socket: socketRef.current,
    notifications,
    setNotifications,
    unreadCount,
    setUnreadCount,
    connected,
    refreshUnread,
  }), [notifications, unreadCount, connected, refreshUnread])

  return <SocketContext.Provider value={value}>{children}</SocketContext.Provider>
}

export function useSocket() {
  const context = useContext(SocketContext)
  if (!context) throw new Error('useSocket must be used inside SocketProvider')
  return context
}
