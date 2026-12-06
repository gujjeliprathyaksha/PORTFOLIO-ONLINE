import { renderHook, act } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { completeTerminalCommand, navigateHistory, parseTerminalCommand } from '../utils/terminal.js'
import { mapVoicePhrase } from '../utils/voiceNavigation.js'
import { useVoiceRecognition } from '../hooks/useVoiceRecognition.js'

describe('F-10 terminal and voice', () => {
  it('accepts known commands and rejects unknown commands safely', () => {
    expect(parseTerminalCommand('  HELP extra')).toBe('help')
    expect(parseTerminalCommand('projects')).toBe('projects')
    expect(parseTerminalCommand('rm -rf /')).toBeNull()
  })

  it('completes command names and navigates history', () => {
    expect(completeTerminalCommand('pro')).toBe('projects')
    expect(navigateHistory(['help', 'projects'], -1, 'up')).toEqual({ index: 1, value: 'projects' })
    expect(navigateHistory(['help', 'projects'], 1, 'down')).toEqual({ index: -1, value: '' })
  })

  it('maps language keywords to portfolio routes', () => {
    expect(mapVoicePhrase('show projects', { projects: ['projects', 'show projects'] })).toBe('/projects')
    expect(mapVoicePhrase('tell me about AI', { projects: ['projects'] })).toBeNull()
  })

  it('reports unsupported Speech Recognition safely', () => {
    const previous = window.SpeechRecognition
    const previousWebkit = window.webkitSpeechRecognition
    delete window.SpeechRecognition
    delete window.webkitSpeechRecognition
    const { result } = renderHook(() => useVoiceRecognition('en'))
    expect(result.current.supported).toBe(false)
    act(() => result.current.start())
    expect(result.current.error).toBe('Voice input is not supported in this browser')
    window.SpeechRecognition = previous
    window.webkitSpeechRecognition = previousWebkit
  })
})
