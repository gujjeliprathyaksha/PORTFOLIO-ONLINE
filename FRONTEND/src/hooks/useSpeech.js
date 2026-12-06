import { useEffect, useRef, useState } from 'react'
import { t } from '../i18n'

export function useSpeech(lang) {
  const [supported] = useState(() => typeof window !== 'undefined' && 'speechSynthesis' in window)
  const [voices, setVoices] = useState([])
  const [speaking, setSpeaking] = useState(false)
  const [error, setError] = useState('')
  const utteranceRef = useRef(null)

  useEffect(() => {
    if (!supported) return
    const load = () => setVoices(window.speechSynthesis.getVoices())
    load()
    window.speechSynthesis.addEventListener?.('voiceschanged', load)
    return () => window.speechSynthesis.removeEventListener?.('voiceschanged', load)
  }, [supported])

  useEffect(() => () => {
    if (supported) window.speechSynthesis.cancel()
  }, [supported])

  const speak = (text) => {
    if (!supported) return
    window.speechSynthesis.cancel()
    const prefix = lang === 'te' ? 'te' : lang === 'hi' ? 'hi' : 'en'
    const voice = voices.find((item) => item.lang?.toLowerCase().startsWith(prefix))
    if (!voice) {
      setError(t('welcome.voiceUnavailable'))
      return
    }
    setError('')
    const utterance = new SpeechSynthesisUtterance(text)
    utterance.voice = voice
    utterance.lang = voice.lang
    utterance.onend = () => setSpeaking(false)
    utterance.onerror = () => setSpeaking(false)
    utteranceRef.current = utterance
    setSpeaking(true)
    window.speechSynthesis.speak(utterance)
  }

  const mute = () => {
    if (supported) window.speechSynthesis.cancel()
    setSpeaking(false)
  }

  const stop = mute
  return { supported, speaking, error, speak, mute, stop, voices }
}
