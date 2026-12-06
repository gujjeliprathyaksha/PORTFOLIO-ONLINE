import { useEffect, useRef, useState } from 'react'
import { Mic, Square } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { getPublicProfile } from '../services/profile.js'
import { getSkills } from '../services/skills.js'
import { getProjects } from '../services/projects.js'
import { getEducation } from '../services/education.js'
import { getAchievements } from '../services/achievements.js'
import { chatWithAssistant } from '../services/ai.js'
import { normaliseError } from '../services/http.js'
import { useLanguage } from '../context/LanguageContext.jsx'
import { getVoiceKeywords } from '../i18n'
import { useVoiceRecognition } from '../hooks/useVoiceRecognition.js'
import { useSpeech } from '../hooks/useSpeech.js'
import { mapAiError } from '../utils/ai.js'
import { completeTerminalCommand, navigateHistory, parseTerminalCommand, terminalCommands } from '../utils/terminal.js'
import { mapVoicePhrase } from '../utils/voiceNavigation.js'

export default function TerminalPage() {
  const navigate = useNavigate()
  const { lang, l } = useLanguage()
  const recognition = useVoiceRecognition(lang)
  const speech = useSpeech(lang)
  const cacheRef = useRef({})
  const inputRef = useRef(null)
  const historyRef = useRef([])
  const historyIndexRef = useRef(-1)
  const [input, setInput] = useState('')
  const [output, setOutput] = useState([
    { type: 'text', text: 'Portfolio terminal ready. Type help.' },
  ])
  const [voiceSettings, setVoiceSettings] = useState(() => {
    try { return JSON.parse(localStorage.getItem('pf_voice')) || { replies: true, mute: false } }
    catch { return { replies: true, mute: false } }
  })

  useEffect(() => {
    localStorage.setItem('pf_voice', JSON.stringify(voiceSettings))
  }, [voiceSettings])
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => () => speech.stop(), [])

  const append = (text, type = 'text') => setOutput((current) => [...current, { type, text }])

  const load = async (key, loader) => {
    if (cacheRef.current[key]) return cacheRef.current[key]
    const result = await loader()
    const data = result.data || []
    cacheRef.current[key] = data
    return data
  }

  const execute = async (raw) => {
    const command = parseTerminalCommand(raw)
    if (!command) {
      const shown = String(raw || '').trim()
      append(`command not found: ${shown}. Type help.`)
      return
    }
    if (command === 'clear') {
      setOutput([])
      return
    }
    append(`$ ${raw}`, 'prompt')
    if (command === 'help') {
      append(`Available: ${terminalCommands.join(', ')}`)
      return
    }
    try {
      if (command === 'about') {
        const profile = await load('profile', getPublicProfile)
        append(`${profile.fullName || ''} — ${l(profile.headline)}`)
      } else if (command === 'skills') {
        const skills = await load('skills', getSkills)
        append(skills.length ? skills.map((skill) => `${skill.name}: ${skill.level}%`).join('\n') : 'No skills found.')
      } else if (command === 'projects') {
        const result = await getProjects({ limit: 50 })
        const projects = await load('projects', () => Promise.resolve(result))
        append(projects.length ? projects.map((project) => `${l(project.title)} — ${l(project.shortDescription)}`).join('\n') : 'No projects found.')
      } else if (command === 'education') {
        const education = await load('education', getEducation)
        append(education.length ? education.map((item) => `${item.institution}: ${l(item.course)} (${item.startYear}-${item.endYear || 'Present'})`).join('\n') : 'No education found.')
      } else if (command === 'achievements') {
        const achievements = await load('achievements', getAchievements)
        append(achievements.length ? achievements.map((item) => `${l(item.title)} — ${item.organization || ''}`).join('\n') : 'No achievements found.')
      } else if (command === 'contact') {
        const profile = await load('profile', getPublicProfile)
        append(`${profile.email || ''}${profile.phone ? ` | ${profile.phone}` : ''}`)
      }
    } catch (error) {
      append(normaliseError(error).message)
    }
  }

  useEffect(() => {
    if (!recognition.transcript || recognition.state !== 'processing') return
    const text = recognition.transcript
    const route = mapVoicePhrase(text, getVoiceKeywords(lang))
    if (route) {
      const confirmation = route.includes('/portfolio#') ? 'Opening section.' : `Opening ${route}.`
      append(`voice: ${text}`)
      if (voiceSettings.replies && !voiceSettings.mute) speech.speak(confirmation)
      if (route.includes('#')) {
        const [pathname, hash] = route.split('#')
        navigate(pathname)
        window.setTimeout(() => document.getElementById(hash)?.scrollIntoView({ behavior: 'smooth' }), 300)
      } else {
        navigate(route)
      }
      return
    }
    append(`voice: ${text}`)
    void (async () => {
      try {
        const result = await chatWithAssistant({ message: text, language: lang, history: [] })
        const reply = result.data?.reply || result.data?.message || ''
        append(reply)
        if (reply && voiceSettings.replies && !voiceSettings.mute) speech.speak(reply)
      } catch (error) {
        append(mapAiError(normaliseError(error)))
      }
    })()
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [recognition.transcript, recognition.state])

  const onKeyDown = (event) => {
    if (event.key === 'Enter') {
      const raw = input
      historyRef.current = [...historyRef.current, raw]
      historyIndexRef.current = -1
      setInput('')
      execute(raw)
    } else if (event.key === 'ArrowUp') {
      event.preventEvent?.()
      event.preventDefault()
      const result = navigateHistory(historyRef.current, historyIndexRef.current, 'up')
      historyIndexRef.current = result.index
      setInput(result.value)
    } else if (event.key === 'ArrowDown') {
      event.preventDefault()
      const result = navigateHistory(historyRef.current, historyIndexRef.current, 'down')
      historyIndexRef.current = result.index
      setInput(result.value)
    } else if (event.key === 'Tab') {
      event.preventDefault()
      setInput((current) => completeTerminalCommand(current))
    }
  }

  return (
    <main className="page-shell">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3"><h1 className="page-title">Terminal</h1><div className="flex items-center gap-2"><label className="text-xs text-muted"><input type="checkbox" checked={voiceSettings.replies} onChange={(event) => setVoiceSettings((current) => ({ ...current, replies: event.target.checked }))} /> Voice replies</label><button type="button" onClick={() => setVoiceSettings((current) => ({ ...current, mute: !current.mute }))} className="rounded-xl border border-border px-3 py-2 text-xs">{voiceSettings.mute ? 'Unmute' : 'Mute'}</button></div></div>
      <div className="rounded-2xl border border-border bg-slate-950 text-slate-100 shadow-2xl" onClick={() => inputRef.current?.focus()}>
        <div className="max-h-[420px] min-h-[420px] overflow-y-auto p-4 font-mono text-sm">
          {output.map((item, index) => <div key={index} className={item.type === 'prompt' ? 'mt-3 text-emerald-400' : 'mt-2 whitespace-pre-wrap'}>{item.text}</div>)}
          <div className="mt-3 flex items-center">
            <span className="mr-2 text-emerald-400">$</span>
            <input ref={inputRef} value={input} onChange={(event) => setInput(event.target.value)} onKeyDown={onKeyDown} className="min-w-0 flex-1 border-0 bg-transparent text-slate-100 outline-none caret-emerald-400" aria-label="Terminal command" autoComplete="off" />
          </div>
        </div>
      </div>
      <div className="mt-4 flex flex-wrap items-center gap-3">
        {recognition.supported ? <button type="button" onClick={recognition.start} className="inline-flex h-10 items-center gap-2 rounded-xl border border-border px-3 text-sm" aria-label="Start voice input"><Mic size={17} />Listen</button> : <span title="Voice input is not supported in this browser" className="text-xs text-muted">Voice input is not supported in this browser</span>}
        {recognition.state === 'listening' ? <button type="button" onClick={recognition.stop} className="inline-flex h-10 items-center gap-2 rounded-xl border border-red-500/30 px-3 text-sm"><Square size={15} />Stop listening</button> : null}
        {speech.speaking ? <button type="button" onClick={speech.stop} className="inline-flex h-10 items-center gap-2 rounded-xl border border-border px-3 text-sm"><Square size={15} />Stop voice reply</button> : null}
        {recognition.transcript ? <p className="text-sm">Transcript: {recognition.transcript}</p> : null}
        {recognition.error ? <p role="alert" className="text-sm text-red-500">{recognition.error}</p> : null}
        {speech.error ? <p role="alert" className="text-sm text-amber-500">{speech.error}</p> : null}
      </div>
    </main>
  )
}
