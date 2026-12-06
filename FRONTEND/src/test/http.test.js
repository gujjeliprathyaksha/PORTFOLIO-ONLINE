import { describe, expect, it } from 'vitest'
import { http, unwrap } from '../services/http.js'
import { configureAuthInterceptors, setAccessToken } from '../services/http.js'
import { login } from '../services/auth.js'
import { normaliseError } from '../services/http.js'

describe('shared HTTP mock service', () => {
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
})
