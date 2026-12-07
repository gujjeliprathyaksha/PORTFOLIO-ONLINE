import axios from 'axios'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { http, unwrap } from '../services/http.js'
import { configureAuthInterceptors, setAccessToken } from '../services/http.js'
import { login } from '../services/auth.js'
import { normaliseError } from '../services/http.js'
import { mockAdapter } from '../mocks/mockAdapter.js'

describe('shared HTTP mock service', () => {
  beforeEach(() => {
    http.defaults.adapter = mockAdapter
  })

  it('returns the contract-shaped response for a public profile', async () => {
    const response = await http.get('/profile')
    const result = unwrap(response)

    expect(response.data.success).toBe(true)
    expect(response.data.message).toEqual(expect.any(String))
    expect(result.data.fullName).toBe('Sample Developer')
  })
})

describe('admin authentication mock', () => {
  it('returns backend login errors in normalized form', async () => {
    try {
      await login({ email: 'locked@example.com', password: 'Password123' })
    } catch (error) {
      const normalized = normaliseError(error)
      expect(normalized.code).toBe('ACCOUNT_LOCKED')
      expect(normalized.message).toContain('locked')
    }
  })

  it('refreshes once and replays concurrent expired requests', async () => {
    setAccessToken('expired-token')
    let refreshCount = 0
    configureAuthInterceptors(async () => {
      refreshCount += 1
      return 'new-token'
    }, () => {})

    const results = await Promise.allSettled([
      http.get('/admin/expired-test'),
      http.get('/admin/expired-test'),
    ])

    expect(results.every((result) => result.status === 'fulfilled')).toBe(true)
    expect(refreshCount).toBe(1)
  })

  it('uses the refresh cookie without bearer headers on cookie-only auth endpoints', async () => {
    setAccessToken('memory-access-token')
    const originalAdapter = http.defaults.adapter
    const requests = []
    http.defaults.adapter = async (config) => {
      requests.push(config)
      return {
        data: { success: true, message: 'ok', data: null },
        status: 200,
        statusText: 'OK',
        headers: {},
        config,
      }
    }

    try {
      await http.post('/auth/refresh')
      await http.post('/auth/logout')
      await http.post('/auth/forgot-password', { email: 'admin@example.com' })
      await http.get('/auth/me')
    } finally {
      http.defaults.adapter = originalAdapter
    }

    expect(http.defaults.withCredentials).toBe(true)
    expect(requests.slice(0, 3).every((config) => !config.headers.Authorization)).toBe(true)
    expect(requests[3].headers.Authorization).toBe('Bearer memory-access-token')
  })

  it('clears the in-memory token and notifies once on an unauthorized protected request', async () => {
    setAccessToken('expired-access-token')
    const onSessionExpired = vi.fn()
    configureAuthInterceptors(async () => 'unused-token', onSessionExpired)
    const originalAdapter = http.defaults.adapter
    const authorizations = []
    http.defaults.adapter = async (config) => {
      authorizations.push(config.headers.Authorization)
      if (config.url === '/admin/unauthorized-test') {
        throw new axios.AxiosError('Please sign in', 'ERR_BAD_REQUEST', config, null, {
          data: { success: false, code: 'UNAUTHENTICATED', message: 'Please sign in' },
          status: 401,
          statusText: 'Unauthorized',
          headers: {},
          config,
        })
      }
      return {
        data: { success: true, message: 'ok', data: null },
        status: 200,
        statusText: 'OK',
        headers: {},
        config,
      }
    }

    try {
      await expect(http.get('/admin/unauthorized-test')).rejects.toMatchObject({
        response: { status: 401 },
      })
      await http.get('/admin/after-unauthorized')
    } finally {
      http.defaults.adapter = originalAdapter
    }

    expect(onSessionExpired).toHaveBeenCalledOnce()
    expect(authorizations).toEqual(['Bearer expired-access-token', undefined])
  })
})
