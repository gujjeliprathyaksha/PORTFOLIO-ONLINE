import { act, renderHook } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { useInstallPrompt } from '../hooks/useInstallPrompt.js'

describe('F-12 PWA install', () => {
  it('captures beforeinstallprompt and exposes install prompt', () => {
    const { result } = renderHook(() => useInstallPrompt())
    expect(result.current.canInstall).toBe(false)
    const event = new Event('beforeinstallprompt')
    Object.assign(event, {
      preventDefault: () => {},
      prompt: () => Promise.resolve(),
      userChoice: Promise.resolve({ outcome: 'accepted' }),
    })
    act(() => window.dispatchEvent(event))
    expect(result.current.canInstall).toBe(true)
  })
})
