import { useState } from 'react'
import toast from 'react-hot-toast'
import { generateDraft } from '../../services/ai.js'
import { normaliseError } from '../../services/http.js'
import { mapAiError } from '../../utils/ai.js'
import { Button, Card, Modal, Select, Textarea } from '../ui/UI.jsx'

export default function AiDraftPanel({ open, onClose, kind, onUse }) {
  const [draftKind, setDraftKind] = useState(kind || 'project')
  const [notes, setNotes] = useState('')
  const [draft, setDraft] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const generate = async () => {
    setLoading(true)
    setError('')
    try {
      const result = await generateDraft({ kind: draftKind, notes })
      setDraft(result.data?.draft || result.data?.content || '')
    } catch (requestError) {
      setError(mapAiError(normaliseError(requestError)))
    } finally {
      setLoading(false)
    }
  }

  const useDraft = () => {
    if (!draft) return
    onUse(draft)
    toast.success('Draft added to the form')
    onClose()
  }

  return (
    <Modal open={open} title="Draft with AI" onClose={onClose}>
      <div className="space-y-4">
        <Select label="Kind" value={draftKind} onChange={(event) => setDraftKind(event.target.value)}><option value="project">Project</option><option value="blog">Blog</option><option value="achievement">Achievement</option><option value="resume">Resume summary</option><option value="settings">Settings</option></Select>
        <Textarea label="Notes" value={notes} onChange={(event) => setNotes(event.target.value)} />
        <Button loading={loading} onClick={generate}>Generate</Button>
        {error ? <p role="alert" className="rounded-xl border border-red-500/20 p-3 text-sm text-red-500">{error}</p> : null}
        {draft ? (
          <Card className="p-4"><Textarea label="Draft" value={draft} onChange={(event) => setDraft(event.target.value)} /><div className="mt-3 flex justify-end gap-2"><Button variant="secondary" onClick={() => setDraft('')}>Discard</Button><Button onClick={useDraft}>Use this draft</Button></div></Card>
        ) : null}
      </div>
    </Modal>
  )
}
