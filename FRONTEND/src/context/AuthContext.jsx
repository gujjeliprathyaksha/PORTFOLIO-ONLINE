import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import toast from 'react-hot-toast'
import { configureAuthInterceptors, setAccessToken as setHttpAccessToken } from '../services/http.js'
import { getCurrentAdmin, login as loginRequest, refreshSession, logout as logoutRequest } from '../services/auth.js'
import { t } from '../i18n'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [accessToken, setAccessTokenState] = useState(null)
  const [admin, setAdmin] = useState(null)
  const [initialLoading, setInitialLoading] = useState(
    window.location.pathname.startsWith('/admin') &&
      !['/admin/login', '/admin/forgot-password', '/admin/reset-password'].includes(window.location.pathname),
  )

  const clearAuth = useCallback(() => {
    setAccessTokenState(null)
    setHttpAccessToken(null)
    setAdmin(null)
  }, [])

  const handleSessionExpired = useCallback(() => {
    clearAuth()
    toast.error(t('auth.sessionExpired'))
    if (window.location.pathname !== '/admin/login') {
      window.location.assign('/admin/login')
    }
  }, [clearAuth])

  useEffect(() => {
    const refreshAccessToken = async () => {
      const refreshed = await refreshSession()
      return refreshed.data.accessToken
    }
    configureAuthInterceptors(refreshAccessToken, handleSessionExpired)

    const isProtectedAdminPath = window.location.pathname.startsWith('/admin') &&
      !['/admin/login', '/admin/forgot-password', '/admin/reset-password'].includes(window.location.pathname)
    if (!isProtectedAdminPath) {
      setInitialLoading(false)
      return
    }

    let active = true
    async function restoreSession() {
      try {
        const refreshed = await refreshSession()
        if (!active) return
        setAccessTokenState(refreshed.data.accessToken)
        setHttpAccessToken(refreshed.data.accessToken)
        const current = await getCurrentAdmin()
        if (!active) return
        setAdmin(current.data)
      } catch {
        clearAuth()
      } finally {
        if (active) setInitialLoading(false)
      }
    }
    restoreSession()
    return () => { active = false }
  }, [clearAuth, handleSessionExpired])

  const login = useCallback(async (credentials) => {
    const result = await loginRequest(credentials)
    setAccessTokenState(result.data.accessToken)
    setHttpAccessToken(result.data.accessToken)
    setAdmin(result.data.admin)
    setInitialLoading(false)
    return result.data
  }, [])

  const logout = useCallback(async () => {
    try {
      await logoutRequest()
    } finally {
      clearAuth()
    }
  }, [clearAuth])

  const value = useMemo(() => ({
    accessToken,
    admin,
    initialLoading,
    login,
    logout,
    clearAuth,
  }), [accessToken, admin, initialLoading, login, logout, clearAuth])

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) throw new Error('useAuth must be used inside AuthProvider')
  return context
}
