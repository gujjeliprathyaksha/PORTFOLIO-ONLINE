import { useRef, useState } from 'react'
import { Bot, Send, Trash2 } from 'lucide-react'
import { chatWithAssistant } from '../../services/ai.js'
import { normaliseError } from '../../services/http.js'
import { mapAiError, trimChatHistory } from '../../utils/ai.js'
import { useLanguage } from '../../context/LanguageContext.jsx'
import { useSettings } from '../../context/SettingsContext.jsx'
import { Button, Modal, Textarea } from '../ui/UI.jsx'

export default function AIChatWidget() {
  const { lang } = useLanguage()
  const { settings } = useSettings()
  const [open, setOpen] = useState(false)
  const [message, setMessage] = useState('')
  const [messages, setMessages] = useState([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [retryMessage, setRetryMessage] = useState('')
  const sending = useRef(false)

  if (!settings?.features?.aiAssistant) return null

  const send = async (text = message, retry = false) => {
    const clean = text.trim()
    if (!clean || clean.length > 500 || sending.current || (retry && clean !== retryMessage)) return
    sending.current = true
    const previousMessages = retry ? messages.slice(0, -1) : messages
    const nextMessages = retry ? messages : [...messages, { role: 'user', content: clean }]
    setMessages(nextMessages)
    if (!retry) setMessage('')
    setLoading(true)
    setError('')
    try {
      const history = trimChatHistory(previousMessages.map((item) => ({ role: item.role, content: item.content })), 8)
      const result = await chatWithAssistant({ message: clean, language: lang, history })
      const reply = result.data?.reply || result.data?.message
      if (typeof reply !== 'string' || !reply.trim()) throw new Error('The assistant returned an empty response. Please retry.')
      setMessages((current) => [...current, { role: 'assistant', content: reply }])
      setRetryMessage('')
    } catch (requestError) {
      setError(mapAiError(normaliseError(requestError)))
      setRetryMessage(clean)
    } finally {
      sending.current = false
      setLoading(false)
    }
  }

  const starters = lang === 'te'
    ? ['నాకు ఈ పోర్ట్ఫోలియో గురించి చెప్పండి', 'ఏ ప్రాజెక్టులు ఉన్నాయి?', 'ఎలాంటి నైపుణ్యాలు ఉన్నాయి?']
    : lang === 'hi'
      ? ['इस पोर्टफोलियो के बारे में बताएं', 'यहां कौन से प्रोजेक्ट हैं?', 'मुख्य कौशल कौन से हैं?']
      : ['Tell me about this portfolio', 'Which projects should I explore?', 'What are the main skills?']

  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className="fixed bottom-5 right-5 z-40 grid h-14 w-14 place-items-center rounded-full bg-accent text-white shadow-2xl" aria-label="AI portfolio assistant"><Bot size={24} /></button>
      <Modal open={open} title="AI portfolio assistant" onClose={() => setOpen(false)}>
        <p className="mb-4 text-xs text-muted">Answers use only portfolio information and may be imperfect.</p>
        {messages.length === 0 ? (
          <div className="mb-4 flex flex-wrap gap-2">{starters.map((starter) => <button key={starter} type="button" onClick={() => send(starter)} className="rounded-full border border-border px-3 py-2 text-xs">{starter}</button>)}</div>
        ) : null}
        <div className="max-h-72 space-y-3 overflow-y-auto" role="log" aria-label="Conversation" aria-busy={loading}>
          {messages.map((item, index) => <div key={index} className={`rounded-xl p-3 text-sm ${item.role === 'user' ? 'ml-10 bg-accent/15' : 'mr-10 border border-border'}`}>{item.content}</div>)}
          {loading ? <div role="status" className="mr-10 rounded-xl border border-border p-3 text-sm text-muted">Thinking...</div> : null}
        </div>
        {error ? <p role="alert" className="mt-3 rounded-xl border border-danger/20 p-3 text-sm text-danger">{error}{retryMessage ? <button type="button" className="ml-2 min-h-11 underline underline-offset-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent" disabled={loading} onClick={() => send(retryMessage, true)}>Retry</button> : null}</p> : null}
        <div className="mt-4">
          <Textarea
            label="Question"
            value={message}
            maxLength={500}
            onChange={(event) => setMessage(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) {
                event.preventDefault()
                void send()
              }
            }}
          />
          <div className="mt-2 flex items-center justify-between"><span className="text-xs text-muted">{message.length} / 500</span><div className="flex gap-2"><Button variant="ghost" aria-label="Clear conversation" disabled={loading} onClick={() => { setMessages([]); setError(''); setRetryMessage('') }}><Trash2 size={16} /></Button><Button loading={loading} disabled={!message.trim()} onClick={() => send()}><Send size={16} />Send</Button></div></div>
        </div>
      </Modal>
    </>
  )
}
