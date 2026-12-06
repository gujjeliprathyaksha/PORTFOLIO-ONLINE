import { useEffect, useRef, useState } from 'react'

export function useVoiceRecognition(lang = 'en') {
  const Recognition = typeof window !== 'undefined'
    ? window.SpeechRecognition || window.webkitSpeechRecognition
    : null
  const recognitionRef = useRef(null)
  const [supported] = useState(Boolean(Recognition))
  const [state, setState] = useState('idle')
  const [transcript, setTranscript] = useState('')
  const [error, setError] = useState('')

  useEffect(() => () => {
    if (recognitionRef.current) recognitionRef.current.abort()
  }, [])

  const start = () => {
    if (!Recognition) {
      setState('error')
      setError('Voice input is not supported in this browser')
      return
    }
    const recognition = new Recognition()
    recognition.lang = lang === 'te' ? 'te-IN' : lang === 'hi' ? 'hi-IN' : 'en-IN'
    recognition.interimResults = false
    recognition.continuous = false
    recognition.onstart = () => { setState('listening'); setError(''); setTranscript('') }
    recognition.onresult = (event) => {
      const text = event.results?.[0]?.[0]?.transcript || ''
      setTranscript(text)
      setState('processing')
    }
    recognition.onerror = (event) => {
      setState('error')
      setError(event.error === 'not-allowed' || event.error === 'service-not-allowed'
        ? 'Microphone permission denied'
        : 'Voice input could not be processed')
    }
    recognition.onend = () => setState((current) => current === 'processing' ? 'processing' : 'idle')
    recognitionRef.current = recognition
    recognition.start()
  }

  const stop = () => {
    if (recognitionRef.current) recognitionRef.current.stop()
  }

  return { supported, state, transcript, error, start, stop }
}
