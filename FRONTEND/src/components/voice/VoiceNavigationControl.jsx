import { useEffect, useState } from 'react'
import { Mic, Square, Volume2, VolumeX } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { getVoiceKeywords } from '../../i18n/index.js'
import { useLanguage as useLanguageContext } from '../../context/LanguageContext.jsx'
import { useSettings } from '../../context/SettingsContext.jsx'
import { useVoiceRecognition } from '../../hooks/useVoiceRecognition.js'
import { useSpeech } from '../../hooks/useSpeech.js'
import { mapVoicePhrase } from '../../utils/voiceNavigation.js'
import { chatWithAssistant } from '../../services/ai.js'
import { normaliseError } from '../../services/http.js'
import { mapAiError } from '../../utils/ai.js'

export default function VoiceNavigationControl() {
  const navigate = useNavigate()
  const { lang } = useLanguageContext()
  const { settings } = useSettings()
  const recognition = useVoiceRecognition(lang)
  const speech = useSpeech(lang)
  const [settingsVoice, setSettingsVoice] = useState(() => {
    try { return JSON.parse(localStorage.getItem('pf_voice')) || { replies: true, mute: false } }
    catch { return { replies: true, mute: false } }
  })
  const [message, setMessage] = useState('')

  useEffect(() => {
    localStorage.setItem('pf_voice', JSON.stringify(settingsVoice))
  }, [settingsVoice])
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => () => speech.stop(), [])

  useEffect(() => {
    if (!recognition.transcript || recognition.state !== 'processing') return
    const text = recognition.transcript
    setMessage(text)
    const route = mapVoicePhrase(text, getVoiceKeywords(lang))
    if (route) {
      const confirmation = 'Opening ' + route
      if (route.includes('#')) {
        const [pathname, hash] = route.split('#')
        navigate(pathname)
        window.setTimeout(() => document.getElementById(hash)?.scrollIntoView({ behavior: 'smooth' }), 300)
      } else {
        navigate(route)
      }
      if (settingsVoice.replies && !settingsVoice.mute) speech.speak(confirmation)
      return
    }
    void (async () => {
      try {
        const result = await chatWithAssistant({ message: text, language: lang, history: [] })
        const reply = result.data?.reply || result.data?.message || ''
        if (reply && settingsVoice.replies && !settingsVoice.mute) speech.speak(reply)
      } catch (error) {
        setMessage(mapAiError(normaliseError(error)))
      }
    })()
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [recognition.transcript, recognition.state])

  if (settings?.features?.voice === false) return null

  return (
    <div className="relative flex items-center">
      {recognition.supported ? (
        <button type="button" onClick={recognition.state === 'listening' ? recognition.stop : recognition.start} className="grid h-10 w-10 place-items-center rounded-xl border border-border" aria-label={recognition.state === 'listening' ? 'Stop voice navigation' : 'Start voice navigation'} title={recognition.state === 'idle' ? 'Start voice navigation' : recognition.state}>
          {recognition.state === 'listening' ? <Square size={16} /> : <Mic size={17} />}
        </button>
      ) : (
        <span title="Voice input is not supported in this browser" className="grid h-10 w-10 place-items-center rounded-xl border border-border text-xs text-muted">Mic</span>
      )}
      <button type="button" onClick={() => setSettingsVoice((current) => ({ ...current, mute: !current.mute }))} className="grid h-10 w-10 place-items-center rounded-xl border border-border" aria-label={settingsVoice.mute ? 'Unmute voice replies' : 'Mute voice replies'} title={settingsVoice.mute ? 'Unmute voice replies' : 'Mute voice replies'}>{settingsVoice.mute ? <VolumeX size={17} /> : <Volume2 size={17} />}</button>
      {message ? <span className="sr-only" aria-live="polite">{message}</span> : null}
      {recognition.error ? <span className="sr-only" role="alert">{recognition.error}</span> : null}
    </div>
  )
}
