import { useState } from 'react'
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

  if (!settings?.features?.aiAssistant) return null

  const send = async (text = message) => {
    const clean = text.trim()
    if (!clean || clean.length > 500) return
    const nextHistory = [...messages, { role: 'user', content: clean }]
    setMessages(nextHistory)
    setMessage('')
    setLoading(true)
    setError('')
    try {
      const history = trimChatHistory(nextHistory.slice(0, -1).map((item) => ({ role: item.role, content: item.content })), 8)
      const result = await chatWithAssistant({ message: clean, language: lang, history })
      setMessages((current) => [...current, { role: 'assistant', content: result.data?.reply || result.data?.message || '' }])
    } catch (requestError) {
      setError(mapAiError(normaliseError(requestError)))
    } finally {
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
        <div className="max-h-72 space-y-3 overflow-y-auto" aria-live="polite" aria-atomic="false">
          {messages.map((item, index) => <div key={index} className={`rounded-xl p-3 text-sm ${item.role === 'user' ? 'ml-10 bg-accent/15' : 'mr-10 border border-border'}`}>{item.content}</div>)}
          {loading ? <div role="status" className="mr-10 rounded-xl border border-border p-3 text-sm text-muted">Thinking...</div> : null}
        </div>
        {error ? <p role="alert" className="mt-3 rounded-xl border border-red-500/20 p-3 text-sm text-red-500">{error}<button type="button" className="ml-2 underline" onClick={() => send(message || messages[messages.length - 1]?.content)}>Retry</button></p> : null}
        <div className="mt-4">
          <Textarea label="Question" value={message} onChange={(event) => setMessage(event.target.value.slice(0, 500))} />
          <div className="mt-2 flex items-center justify-between"><span className="text-xs text-muted">{message.length} / 500</span><div className="flex gap-2"><Button variant="ghost" aria-label="Clear conversation" onClick={() => { setMessages([]); setError('') }}><Trash2 size={16} /></Button><Button loading={loading} disabled={!message.trim()} onClick={() => send()}><Send size={16} />Send</Button></div></div>
        </div>
      </Modal>
    </>
  )
}
