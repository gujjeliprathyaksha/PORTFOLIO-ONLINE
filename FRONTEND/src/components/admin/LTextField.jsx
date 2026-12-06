import { useState } from 'react'
import { Textarea } from '../ui/UI.jsx'

export default function LTextField({ label, value = {}, onChange, multiline = true }) {
  const [lang, setLang] = useState('en')
  const normalized = typeof value === 'string' ? { en: value } : (value || {})
  const update = (next) => onChange({ ...normalized, [lang]: next })
  return (
    <fieldset className="space-y-2">
      <legend className="mb-2 text-sm font-medium">{label}{lang === 'en' ? ' *' : ''}</legend>
      <div className="flex gap-1 rounded-xl border border-border bg-surface p-1" role="tablist" aria-label={label}>
        {['en', 'te', 'hi'].map((item) => <button key={item} type="button" role="tab" aria-selected={lang === item} onClick={() => setLang(item)} className={`rounded-lg px-3 py-2 text-xs font-semibold ${lang === item ? 'bg-accent text-white' : 'text-muted'}`}>{item.toUpperCase()}</button>)}
      </div>
      {multiline
        ? <Textarea label={`${label} (${lang.toUpperCase()})`} value={normalized[lang] || ''} onChange={(event) => update(event.target.value)} required={lang === 'en'} />
        : <input aria-label={`${label} (${lang.toUpperCase()})`} className="w-full rounded-xl border border-border bg-surface px-3 py-2.5" value={normalized[lang] || ''} onChange={(event) => update(event.target.value)} required={lang === 'en'} />}
    </fieldset>
  )
}
