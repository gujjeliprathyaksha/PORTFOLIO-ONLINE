import { Link } from 'react-router-dom'
import { History } from 'lucide-react'

export default function HistoryButton({ model, docId }) {
  if (!model || !docId) return null
  return (
    <Link
      to={`/admin/history?model=${encodeURIComponent(model)}&docId=${encodeURIComponent(docId)}`}
      className="inline-flex h-10 items-center gap-2 rounded-xl border border-border px-3 text-sm"
    >
      <History size={16} />
      History
    </Link>
  )
}
