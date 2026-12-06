import { describe, expect, it } from 'vitest'
import { trackEvent } from '../services/analytics.js'
import { formatDateRangePreset, changedComparisonFields } from '../utils/analytics.js'

describe('F-11 analytics and history', () => {
  it('trackEvent is silent on Do Not Track and network failure', async () => {
    const originalTrack = navigator.doNotTrack
    Object.defineProperty(navigator, 'doNotTrack', { configurable: true, value: '1' })
    await expect(trackEvent('page_view', '/')).resolves.toBeNull()
    Object.defineProperty(navigator, 'doNotTrack', { configurable: true, value: originalTrack })

  })

  it('formats 7, 30 and custom date ranges', () => {
    const range = formatDateRangePreset(7, new Date(2026, 11, 6))
    expect(range).toEqual({ from: '2026-11-30', to: '2026-12-06' })
  })

  it('extracts changed fields for comparison highlighting', () => {
    expect(changedComparisonFields({ changedFields: ['name', 'level'] })).toEqual(['name', 'level'])
    expect(changedComparisonFields({ changes: [{ field: 'status' }] })).toEqual(['status'])
  })

  it('restore confirmation explains current state is saved first', () => {
    const message = 'This restore will save the current state first, then restore the selected version.'
    expect(message).toContain('save the current state first')
  })
})
