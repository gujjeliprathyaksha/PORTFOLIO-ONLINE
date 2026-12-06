import axios from 'axios'
import { mockAdapter } from '../mocks/mockAdapter.js'

const baseURL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api'

export const http = axios.create({
  baseURL,
  withCredentials: true,
  timeout: 20000,
  ...(import.meta.env.VITE_USE_MOCK === 'true' ? { adapter: mockAdapter } : {}),
})

let accessToken = null
let refreshPromise = null
let interceptorsInstalled = false
let sessionExpiredHandler = null

export function setAccessToken(token) {
  accessToken = token
}

export function configureAuthInterceptors(refreshAccessToken, onSessionExpired) {
  sessionExpiredHandler = onSessionExpired
  if (interceptorsInstalled) return
  interceptorsInstalled = true

  http.interceptors.request.use((config) => {
    if (accessToken) {
      config.headers = config.headers || {}
      config.headers.Authorization = `Bearer ${accessToken}`
    }
    return config
  })

  http.interceptors.response.use(
    (response) => response,
    async (error) => {
      const config = error.config
      const payload = error.response?.data
      const isAuthEndpoint = config?.url?.includes('/auth/login') ||
        config?.url?.includes('/auth/refresh')
      if (
        error.response?.status === 401 &&
        payload?.code === 'TOKEN_EXPIRED' &&
        config &&
        !config._retry &&
        !isAuthEndpoint
      ) {
        config._retry = true
        const originalAuthorization = config.headers?.Authorization
        if (
          accessToken &&
          originalAuthorization &&
          originalAuthorization !== `Bearer ${accessToken}`
        ) {
          config.headers.Authorization = `Bearer ${accessToken}`
          return http(config)
        }
        try {
          if (!refreshPromise) {
            refreshPromise = Promise.resolve(refreshAccessToken()).finally(() => {
              refreshPromise = null
            })
          }
          const token = await refreshPromise
          setAccessToken(token)
          config.headers = config.headers || {}
          config.headers.Authorization = `Bearer ${token}`
          return http(config)
        } catch (refreshError) {
          setAccessToken(null)
          if (sessionExpiredHandler) sessionExpiredHandler()
          throw refreshError
        }
      }
      throw error
    },
  )
}

export function unwrap(response) {
  return {
    data: response.data?.data,
    meta: response.data?.meta,
  }
}

export function normaliseError(error) {
  if (axios.isAxiosError(error) && (error.code === 'ECONNABORTED' || !error.response)) {
    return {
      message: 'The server is waking up, please retry in a moment',
      code: 'NETWORK_ERROR',
      status: null,
      errors: [],
    }
  }
  const payload = error?.response?.data
  if (payload?.success === false) {
    return {
      message: payload.message || 'Request failed',
      code: payload.code || 'SERVER_ERROR',
      status: error.response.status,
      errors: payload.errors || [],
    }
  }
  return {
    message: error?.message || 'Request failed',
    code: 'SERVER_ERROR',
    status: error?.response?.status || null,
    errors: [],
  }
}
