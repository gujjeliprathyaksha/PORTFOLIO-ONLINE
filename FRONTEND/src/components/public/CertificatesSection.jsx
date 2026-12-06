import { useEffect, useState } from 'react'
import { Download, ExternalLink } from 'lucide-react'
import { getCertificates } from '../../services/certificates.js'
import { normaliseError } from '../../services/http.js'
import { Badge, Card, EmptyState, ErrorState, Input, Modal, Select, Skeleton } from '../ui/UI.jsx'
import { useLanguage } from '../../context/LanguageContext.jsx'
import { t } from '../../i18n'

export default function CertificatesSection() {
  const { l } = useLanguage()
  const [state, setState] = useState({ loading: true, data: [], error: null })
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState('')
  const [selected, setSelected] = useState(null)
  const load = async () => {
    setState((current) => ({ ...current, loading: true, error: null }))
    try {
      const result = await getCertificates()
      setState({ loading: false, data: result.data || [], error: null })
    } catch (error) {
      setState({ loading: false, data: [], error: normaliseError(error) })
    }
  }
  useEffect(() => { load() }, [])
  const categories = [...new Set(state.data.map((item) => item.category).filter(Boolean))]
  const filtered = state.data.filter((item) =>
    (!search || `${l(item.title)} ${item.issuer || ''}`.toLowerCase().includes(search.toLowerCase())) &&
    (!category || item.category === category),
  )
  return (
    <section id="certificates" className="scroll-mt-24 pt-16">
      <h2 className="page-title">{t('nav.certificates')}</h2>
      <div className="mt-6 grid gap-3 md:grid-cols-[1fr_220px]"><Input label="Search" value={search} onChange={(event) => setSearch(event.target.value)} /><Select label={t('admin.category')} value={category} onChange={(event) => setCategory(event.target.value)}><option value="">All</option>{categories.map((item) => <option key={item} value={item}>{item}</option>)}</Select></div>
      {state.loading ? <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3"><Skeleton className="h-64" /><Skeleton className="h-64" /><Skeleton className="h-64" /></div> : null}
      {state.error ? <div className="mt-6"><ErrorState message={state.error.message} onRetry={load} /></div> : null}
      {!state.loading && !state.error && filtered.length === 0 ? <div className="mt-6"><EmptyState /></div> : null}
      {filtered.length > 0 ? <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{filtered.map((item) => <button key={item.id} type="button" onClick={() => setSelected(item)} className="text-left"><Card className="h-full overflow-hidden p-3 transition hover:-translate-y-1 hover:border-accent/50">{item.image?.url ? <img src={item.image.url} alt="" width="800" height="480" loading="lazy" decoding="async" className="h-48 w-full rounded-xl object-cover" /> : <div className="h-48 rounded-xl bg-border/30" />}<div className="p-2"><Badge tone="neutral">{item.category}</Badge><h3 className="mt-3 font-bold">{l(item.title)}</h3><p className="mt-1 text-sm text-muted">{item.issuer}</p></div></Card></button>)}</div> : null}
      <Modal open={Boolean(selected)} title={selected ? l(selected.title) : ''} onClose={() => setSelected(null)}>
        {selected ? (
          <div>
            {selected.image?.url ? <img src={selected.image.url} alt="" width="800" height="560" loading="lazy" decoding="async" className="max-h-72 w-full rounded-xl object-contain" /> : null}
            <p className="mt-4 text-sm text-muted">{selected.issuer}</p>
            {selected.issueDate ? <p className="mt-2 text-sm">{selected.issueDate}</p> : null}
            {selected.credentialId ? <p className="mt-2 text-sm">Credential ID: {selected.credentialId}</p> : null}
            <div className="mt-5 flex flex-wrap gap-3">{selected.verificationUrl ? <a href={selected.verificationUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 rounded-xl border border-border px-4 py-2 text-sm">Verify link<ExternalLink size={16} /></a> : null}{selected.file?.url ? <a href={selected.file.url} download target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 rounded-xl border border-border px-4 py-2 text-sm"><Download size={16} />Download</a> : null}</div>
          </div>
        ) : null}
      </Modal>
    </section>
  )
}
