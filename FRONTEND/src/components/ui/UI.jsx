import { AnimatePresence, motion } from 'framer-motion'
import { AlertTriangle, Inbox, LoaderCircle, X } from 'lucide-react'
import { useEffect, useId, useRef } from 'react'
import { t } from '../../i18n'

const baseButton =
  'inline-flex min-h-10 items-center justify-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition focus-visible:ring-2 disabled:pointer-events-none disabled:opacity-50'

export function Button({ children, variant = 'primary', loading = false, className = '', ...props }) {
  const variants = {
    primary: 'bg-accent text-white hover:brightness-110',
    secondary: 'border border-border bg-surface text-text hover:bg-border/40',
    ghost: 'bg-transparent text-text hover:bg-border/50',
    danger: 'bg-red-600 text-white hover:bg-red-700',
  }
  return (
    <button className={`${baseButton} ${variants[variant]} ${className}`} disabled={loading || props.disabled} {...props}>
      {loading ? <Spinner size={16} /> : null}
      {children}
    </button>
  )
}

export function Card({ children, className = '', ...props }) {
  return <div className={`glass rounded-2xl p-5 ${className}`} {...props}>{children}</div>
}

export function FieldShell({ label, error, hint, children, required, id: providedId }) {
  const generatedId = useId()
  const id = providedId || generatedId
  return (
    <div className="space-y-2">
      {label ? <label className="block text-sm font-medium" htmlFor={id}>{label}{required ? ' *' : ''}</label> : null}
      {typeof children === 'function' ? children(id) : <div>{children}</div>}
      {hint ? <p className="text-xs text-muted">{hint}</p> : null}
      {error ? <p className="text-xs text-red-500" role="alert">{error}</p> : null}
    </div>
  )
}

export function Input({ label, error, hint, className = '', ...props }) {
  const id = useId()
  return (
    <FieldShell id={id} label={label} error={error} hint={hint} required={props.required}>
      <input id={id} className={`w-full rounded-xl border border-border bg-surface px-3 py-2.5 text-text placeholder:text-muted ${className}`} {...props} />
    </FieldShell>
  )
}

export function Textarea({ label, error, hint, className = '', ...props }) {
  const id = useId()
  return (
    <FieldShell id={id} label={label} error={error} hint={hint} required={props.required}>
      <textarea id={id} className={`min-h-28 w-full rounded-xl border border-border bg-surface px-3 py-2.5 text-text placeholder:text-muted ${className}`} {...props} />
    </FieldShell>
  )
}

export function Select({ label, error, hint, className = '', children, ...props }) {
  const id = useId()
  return (
    <FieldShell id={id} label={label} error={error} hint={hint} required={props.required}>
      <select id={id} className={`w-full rounded-xl border border-border bg-surface px-3 py-2.5 text-text ${className}`} {...props}>{children}</select>
    </FieldShell>
  )
}

export function Modal({ open, title, onClose, children }) {
  const dialogRef = useRef(null)
  useEffect(() => {
    if (!open) return
    const previous = document.activeElement
    const dialog = dialogRef.current
    const focusable = dialog?.querySelector('button, input, textarea, select, [href], [tabindex]:not([tabindex="-1"])')
    focusable?.focus()
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        event.preventDefault()
        onClose()
        return
      }
      if (event.key !== 'Tab' || !dialog) return
      const elements = Array.from(dialog.querySelectorAll('button, input, textarea, select, [href], [tabindex]:not([tabindex="-1"])'))
        .filter((element) => !element.disabled)
      if (!elements.length) {
        event.preventDefault()
        return
      }
      const first = elements[0]
      const last = elements[elements.length - 1]
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault()
        last.focus()
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault()
        first.focus()
      }
    }
    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('keydown', handleKeyDown)
      previous?.focus()
    }
  }, [open, onClose])
  return (
    <AnimatePresence>
      {open ? (
        <motion.div className="fixed inset-0 z-50 grid place-items-center bg-slate-950/70 p-4" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} role="presentation" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
          <motion.section ref={dialogRef} role="dialog" aria-modal="true" aria-label={title} className="glass w-full max-w-lg rounded-2xl p-5" initial={{ y: 12, scale: 0.98 }} animate={{ y: 0, scale: 1 }} exit={{ y: 12, scale: 0.98 }}>
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-lg font-semibold">{title}</h2>
              <button type="button" onClick={onClose} className="grid h-10 w-10 place-items-center rounded-xl hover:bg-border/50" aria-label={t('common.close')}><X size={18} /></button>
            </div>
            {children}
          </motion.section>
        </motion.div>
      ) : null}
    </AnimatePresence>
  )
}

export function ConfirmDialog({ open, title, message, onConfirm, onClose, confirmLabel = t('common.confirm') }) {
  return (
    <Modal open={open} title={title} onClose={onClose}>
      <p className="mb-6 text-sm text-muted">{message}</p>
      <div className="flex justify-end gap-3">
        <Button variant="secondary" onClick={onClose}>{t('common.cancel')}</Button>
        <Button variant="danger" onClick={onConfirm}>{confirmLabel}</Button>
      </div>
    </Modal>
  )
}

export function Badge({ children, tone = 'accent', className = '' }) {
  const tones = { accent: 'bg-accent/15 text-accent', success: 'bg-emerald-500/15 text-emerald-400', warning: 'bg-amber-500/15 text-amber-500', neutral: 'bg-border/60 text-muted' }
  return <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${tones[tone]} ${className}`}>{children}</span>
}

export function Skeleton({ className = '' }) {
  return <div className={`animate-pulse rounded-xl bg-border/70 ${className}`} aria-label={t('common.loading')} />
}

export function EmptyState({ title = t('common.empty'), description }) {
  return (
    <div className="grid min-h-52 place-items-center rounded-2xl border border-dashed border-border p-8 text-center">
      <div><Inbox className="mx-auto mb-3 text-muted" /><h3 className="font-semibold">{title}</h3>{description ? <p className="mt-1 text-sm text-muted">{description}</p> : null}</div>
    </div>
  )
}

export function ErrorState({ message = t('common.error'), onRetry }) {
  return (
    <div role="alert" className="grid min-h-52 place-items-center rounded-2xl border border-red-500/20 bg-red-500/5 p-8 text-center">
      <div><AlertTriangle className="mx-auto mb-3 text-red-500" /><p className="font-medium">{message}</p>{onRetry ? <Button className="mt-4" variant="secondary" onClick={onRetry}>{t('common.retry')}</Button> : null}</div>
    </div>
  )
}

export function Pagination({ page, totalPages = 1, onPageChange }) {
  return (
    <nav className="flex items-center justify-center gap-3" aria-label={t('common.pagination')}>
      <Button variant="secondary" disabled={page <= 1} onClick={() => onPageChange(page - 1)}>{t('common.previous')}</Button>
      <span className="text-sm text-muted">{page} / {totalPages}</span>
      <Button variant="secondary" disabled={page >= totalPages} onClick={() => onPageChange(page + 1)}>{t('common.next')}</Button>
    </nav>
  )
}

export function Tabs({ items, active, onChange }) {
  return (
    <div role="tablist" className="flex gap-1 rounded-xl border border-border bg-surface p-1">
      {items.map((item) => (
        <button key={item.value} role="tab" aria-selected={active === item.value} onClick={() => onChange(item.value)} className={`rounded-lg px-3 py-2 text-sm font-medium ${active === item.value ? 'bg-accent text-white' : 'text-muted hover:text-text'}`}>{item.label}</button>
      ))}
    </div>
  )
}

export function ProgressBar({ value = 0, label }) {
  const safe = Math.max(0, Math.min(100, value))
  return (
    <div className="space-y-1.5">
      {label ? <div className="flex justify-between text-xs"><span>{label}</span><span>{safe}%</span></div> : null}
      <div role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={safe} className="h-2 overflow-hidden rounded-full bg-border"><div className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-sky-400" style={{ width: `${safe}%` }} /></div>
    </div>
  )
}

export function Spinner({ size = 20, className = '' }) {
  return <LoaderCircle aria-label={t('common.loading')} className={`animate-spin ${className}`} size={size} />
}
