import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { AlertTriangle, Inbox, LoaderCircle, X } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Toaster } from 'react-hot-toast'
import { forwardRef, useEffect, useId, useRef, useState } from 'react'
import { t } from '../../i18n'

const focusableSelector = 'a[href], button:not([disabled]), input:not([disabled]), textarea:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])'

function useDialogFocus(open, dialogRef, onClose) {
  const onCloseRef = useRef(onClose)
  onCloseRef.current = onClose

  useEffect(() => {
    if (!open) return undefined
    const previous = document.activeElement
    const previousOverflow = document.body.style.overflow
    const dialog = dialogRef.current
    document.body.style.overflow = 'hidden'
    const focusable = dialog?.querySelectorAll(focusableSelector)
    if (focusable?.length) focusable[0].focus()
    else dialog?.focus()

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        event.preventDefault()
        onCloseRef.current()
        return
      }
      if (event.key !== 'Tab' || !dialog) return
      const elements = Array.from(dialog.querySelectorAll(focusableSelector))
        .filter((element) => element.getAttribute('aria-hidden') !== 'true')
      if (!elements.length) {
        event.preventDefault()
        dialog.focus()
        return
      }
      const first = elements[0]
      const last = elements[elements.length - 1]
      if (event.shiftKey && (document.activeElement === first || document.activeElement === dialog)) {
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
      document.body.style.overflow = previousOverflow
      if (previous instanceof HTMLElement && previous.isConnected) previous.focus()
    }
  }, [open, dialogRef])
}

export function Button({ children, variant = 'primary', loading = false, className = '', type = 'button', disabled = false, ...props }) {
  const variants = {
    primary: 'bg-accent text-white hover:brightness-110 active:brightness-95',
    secondary: 'border border-border bg-surface text-text hover:bg-border/40 active:bg-border/60',
    ghost: 'bg-transparent text-text hover:bg-border/50 active:bg-border/70',
    danger: 'bg-danger text-white hover:brightness-110 active:brightness-95',
  }
  return (
    <button
      type={type}
      className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-control px-4 py-2 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:pointer-events-none disabled:opacity-50 ${variants[variant] || variants.primary} ${className}`}
      disabled={loading || disabled}
      aria-busy={loading || undefined}
      {...props}
    >
      {loading ? <Spinner size={16} announce={false} /> : null}
      {children}
    </button>
  )
}

export function Card({ children, className = '', ...props }) {
  return <div className={`glass p-5 ${className}`} {...props}>{children}</div>
}

export function PageContainer({ children, className = '', ...props }) {
  const { width = 'wide', ...elementProps } = props
  const widths = { wide: 'max-w-7xl', content: 'max-w-6xl', narrow: 'max-w-3xl' }
  return <div className={`mx-auto w-full px-page py-section ${widths[width] || widths.wide} ${className}`} {...elementProps}>{children}</div>
}

export function Table({ children, label = t('common.table'), caption, className = '', ...props }) {
  return (
    <div className="table-scroll">
      <table aria-label={caption ? undefined : label} className={`table-base ${className}`} {...props}>
        {caption ? <caption className="sr-only">{caption}</caption> : null}
        {children}
      </table>
    </div>
  )
}

export function FieldShell({ label, error, hint, children, required, id: providedId }) {
  const generatedId = useId()
  const id = providedId || generatedId
  const hintId = hint ? `${id}-hint` : undefined
  const errorId = error ? `${id}-error` : undefined
  return (
    <div className="space-y-2">
      {label ? <label className="block text-sm font-medium" htmlFor={id}>{label}{required ? ' *' : ''}</label> : null}
      {typeof children === 'function' ? children(id) : <div>{children}</div>}
      {hint ? <p id={hintId} className="text-xs text-muted">{hint}</p> : null}
      {error ? <p id={errorId} className="text-xs text-danger" role="alert">{error}</p> : null}
    </div>
  )
}

function describedBy(id, hint, error, existing) {
  return [existing, hint ? `${id}-hint` : null, error ? `${id}-error` : null].filter(Boolean).join(' ') || undefined
}

export const Input = forwardRef(function Input({ label, error, hint, className = '', id: providedId, ...props }, ref) {
  const generatedId = useId()
  const id = providedId || generatedId
  return (
    <FieldShell id={id} label={label} error={error} hint={hint} required={props.required}>
      <input {...props} ref={ref} id={id} aria-invalid={error ? true : undefined} aria-describedby={describedBy(id, hint, error, props['aria-describedby'])} className={`field-control ${className}`} />
    </FieldShell>
  )
})

export const Textarea = forwardRef(function Textarea({ label, error, hint, className = '', id: providedId, ...props }, ref) {
  const generatedId = useId()
  const id = providedId || generatedId
  return (
    <FieldShell id={id} label={label} error={error} hint={hint} required={props.required}>
      <textarea {...props} ref={ref} id={id} aria-invalid={error ? true : undefined} aria-describedby={describedBy(id, hint, error, props['aria-describedby'])} className={`field-control min-h-28 ${className}`} />
    </FieldShell>
  )
})

export const Select = forwardRef(function Select({ label, error, hint, className = '', children, id: providedId, ...props }, ref) {
  const generatedId = useId()
  const id = providedId || generatedId
  return (
    <FieldShell id={id} label={label} error={error} hint={hint} required={props.required}>
      <select {...props} ref={ref} id={id} aria-invalid={error ? true : undefined} aria-describedby={describedBy(id, hint, error, props['aria-describedby'])} className={`field-control ${className}`}>{children}</select>
    </FieldShell>
  )
})

export function Modal({ open, title, onClose, children }) {
  const dialogRef = useRef(null)
  const titleId = useId()
  const reduceMotion = useReducedMotion()
  useDialogFocus(open, dialogRef, onClose)
  return (
    <AnimatePresence>
      {open ? (
        <motion.div className="fixed inset-0 z-50 grid place-items-center overflow-y-auto bg-slate-950/70 p-4" initial={reduceMotion ? false : { opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} role="presentation" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
          <motion.section ref={dialogRef} tabIndex={-1} role="dialog" aria-modal="true" aria-labelledby={titleId} className="glass my-auto w-full max-w-lg p-5" initial={reduceMotion ? false : { y: 12, scale: 0.98 }} animate={{ y: 0, scale: 1 }} exit={reduceMotion ? { opacity: 0 } : { y: 12, scale: 0.98 }}>
            <div className="mb-4 flex items-center justify-between">
              <h2 id={titleId} className="text-lg font-semibold">{title}</h2>
              <button type="button" onClick={onClose} className="grid h-10 w-10 place-items-center rounded-xl hover:bg-border/50" aria-label={t('common.close')}><X size={18} /></button>
            </div>
            {children}
          </motion.section>
        </motion.div>
      ) : null}
    </AnimatePresence>
  )
}

export function Drawer({ open, title, onClose, children, id }) {
  const drawerRef = useRef(null)
  const titleId = useId()
  const reduceMotion = useReducedMotion()
  useDialogFocus(open, drawerRef, onClose)
  return (
    <AnimatePresence>
      {open ? (
        <motion.div className="fixed inset-0 z-50 bg-slate-950/70" initial={reduceMotion ? false : { opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} role="presentation" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
          <motion.aside id={id} ref={drawerRef} tabIndex={-1} role="dialog" aria-modal="true" aria-labelledby={titleId} className="glass flex h-dvh w-[min(21rem,88vw)] flex-col overflow-hidden rounded-none p-5 shadow-panel" initial={reduceMotion ? false : { x: -24 }} animate={{ x: 0 }} exit={reduceMotion ? { opacity: 0 } : { x: -24 }}>
            <div className="mb-5 flex shrink-0 items-center justify-between gap-3">
              <h2 id={titleId} className="text-lg font-semibold">{title}</h2>
              <button type="button" onClick={onClose} className="grid h-11 w-11 shrink-0 place-items-center rounded-control text-muted hover:bg-border/40 hover:text-text" aria-label={t('common.close')}><X size={20} /></button>
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto">{children}</div>
          </motion.aside>
        </motion.div>
      ) : null}
    </AnimatePresence>
  )
}

export function DropdownMenu({ label, trigger, children, align = 'right' }) {
  const [open, setOpen] = useState(false)
  const rootRef = useRef(null)
  const triggerRef = useRef(null)
  const menuRef = useRef(null)
  const triggerId = useId()
  const menuId = useId()

  useEffect(() => {
    if (!open) return undefined
    const focusFirst = () => menuRef.current?.querySelector('[role="menuitem"]:not([disabled])')?.focus()
    focusFirst()
    const handlePointerDown = (event) => {
      if (!rootRef.current?.contains(event.target)) setOpen(false)
    }
    const handleKeyDown = (event) => {
      const items = Array.from(menuRef.current?.querySelectorAll('[role="menuitem"]:not([disabled])') || [])
      const currentIndex = items.indexOf(document.activeElement)
      if (event.key === 'Escape') {
        event.preventDefault()
        setOpen(false)
        triggerRef.current?.focus()
      } else if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
        event.preventDefault()
        const offset = event.key === 'ArrowDown' ? 1 : -1
        items[(currentIndex + offset + items.length) % items.length]?.focus()
      } else if (event.key === 'Home') {
        event.preventDefault()
        items[0]?.focus()
      } else if (event.key === 'End') {
        event.preventDefault()
        items[items.length - 1]?.focus()
      } else if (event.key === 'Tab') {
        setOpen(false)
      }
    }
    document.addEventListener('pointerdown', handlePointerDown)
    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown)
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [open])

  const closeAfterSelection = (event) => {
    if (event.target.closest?.('[role="menuitem"]')) setOpen(false)
  }

  return (
    <div ref={rootRef} className="relative">
      <button ref={triggerRef} id={triggerId} type="button" aria-label={label} aria-haspopup="menu" aria-expanded={open} aria-controls={menuId} onClick={() => setOpen((current) => !current)} className="inline-flex min-h-11 items-center gap-2 rounded-control focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-background">
        {trigger}
      </button>
      {open ? (
        <div ref={menuRef} id={menuId} role="menu" aria-labelledby={triggerId} className={`dropdown-panel absolute top-[calc(100%+0.5rem)] z-50 min-w-56 ${align === 'left' ? 'left-0' : 'right-0'}`} onClick={closeAfterSelection}>
          {children}
        </div>
      ) : null}
    </div>
  )
}

export function MenuItem({ children, to, onClick, className = '', ...props }) {
  const classes = `flex min-h-11 w-full items-center gap-2 rounded-control px-3 py-2 text-left text-sm text-text outline-none hover:bg-border/40 focus-visible:bg-border/40 focus-visible:ring-2 focus-visible:ring-accent ${className}`
  if (to) {
    return <Link to={to} role="menuitem" tabIndex={-1} className={classes} onClick={onClick} {...props}>{children}</Link>
  }
  return <button type="button" role="menuitem" tabIndex={-1} className={classes} onClick={onClick} {...props}>{children}</button>
}

export function ConfirmDialog({ open, title, message, onConfirm, onClose, confirmLabel = t('common.confirm'), loading = false }) {
  return (
    <Modal open={open} title={title} onClose={onClose}>
      <p className="mb-6 text-sm text-muted">{message}</p>
      <div className="flex justify-end gap-3">
        <Button variant="secondary" onClick={onClose}>{t('common.cancel')}</Button>
        <Button variant="danger" loading={loading} onClick={onConfirm}>{confirmLabel}</Button>
      </div>
    </Modal>
  )
}

export function Badge({ children, tone = 'accent', className = '' }) {
  const tones = {
    accent: 'bg-accent/15 text-accent',
    success: 'bg-success/15 text-success',
    warning: 'bg-warning/15 text-warning',
    danger: 'bg-danger/15 text-danger',
    neutral: 'bg-border/60 text-muted',
  }
  return <span className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold ${tones[tone] || tones.neutral} ${className}`}>{children}</span>
}

export function Skeleton({ className = '', label }) {
  return <div className={`animate-pulse rounded-control bg-border/70 ${className}`} role={label ? 'status' : undefined} aria-label={label} aria-hidden={label ? undefined : true} />
}

export function EmptyState({ title = t('common.empty'), description }) {
  return (
    <div className="grid min-h-52 place-items-center rounded-card border border-dashed border-border p-8 text-center" role="status">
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
  const buttonsRef = useRef([])
  const handleKeyDown = (event, index) => {
    let nextIndex = index
    if (event.key === 'ArrowRight' || event.key === 'ArrowDown') nextIndex = (index + 1) % items.length
    else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') nextIndex = (index - 1 + items.length) % items.length
    else if (event.key === 'Home') nextIndex = 0
    else if (event.key === 'End') nextIndex = items.length - 1
    else return
    event.preventDefault()
    onChange(items[nextIndex].value)
    buttonsRef.current[nextIndex]?.focus()
  }
  return (
    <div role="tablist" aria-label={t('common.tabs')} className="flex flex-wrap gap-1 rounded-card border border-border bg-surface p-1">
      {items.map((item) => (
        <button
          key={item.value}
          ref={(element) => { buttonsRef.current[items.indexOf(item)] = element }}
          type="button"
          role="tab"
          aria-selected={active === item.value}
          tabIndex={active === item.value ? 0 : -1}
          onKeyDown={(event) => handleKeyDown(event, items.indexOf(item))}
          onClick={() => onChange(item.value)}
          className={`min-h-10 rounded-control px-3 py-2 text-sm font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent ${active === item.value ? 'bg-accent text-white' : 'text-muted hover:text-text'}`}
        >{item.label}</button>
      ))}
    </div>
  )
}

export function ProgressBar({ value = 0, label }) {
  const safe = Math.max(0, Math.min(100, value))
  const labelId = useId()
  return (
    <div className="space-y-1.5">
      {label ? <div className="flex justify-between text-xs"><span id={labelId}>{label}</span><span>{safe}%</span></div> : null}
      <div role="progressbar" aria-label={label ? undefined : t('common.progress')} aria-labelledby={label ? labelId : undefined} aria-valuemin={0} aria-valuemax={100} aria-valuenow={safe} className="h-2 overflow-hidden rounded-full bg-border"><div className="h-full rounded-full bg-accent" style={{ width: `${safe}%` }} /></div>
    </div>
  )
}

export function Spinner({ size = 20, className = '', announce = true }) {
  return <span role={announce ? 'status' : undefined} aria-label={announce ? t('common.loading') : undefined} aria-hidden={announce ? undefined : true} className="inline-flex"><LoaderCircle aria-hidden="true" className={`animate-spin ${className}`} size={size} /></span>
}

export function ToastViewport() {
  return (
    <Toaster
      position="top-right"
      toastOptions={{
        duration: 4000,
        className: 'toast-card',
        style: { borderRadius: 'var(--radius-control)', padding: '0.75rem 1rem' },
      }}
    />
  )
}
