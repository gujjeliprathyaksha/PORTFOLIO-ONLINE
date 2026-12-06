import { useCallback, useRef, useState } from 'react'
import { useBlocker } from 'react-router-dom'

export function useModalUnsavedChanges(open, values, onClose) {
  const baseline = useRef(null)
  const [confirmOpen, setConfirmOpen] = useState(false)
  const serializedValues = JSON.stringify(values)
  const dirty = Boolean(open && baseline.current !== serializedValues)
  const blocker = useBlocker(({ currentLocation, nextLocation }) => (
    dirty && currentLocation.pathname !== nextLocation.pathname
  ))

  const markClean = useCallback((nextValues) => {
    baseline.current = JSON.stringify(nextValues)
  }, [])

  const requestClose = useCallback(() => {
    if (dirty) setConfirmOpen(true)
    else onClose()
  }, [dirty, onClose])

  const discard = useCallback(() => {
    setConfirmOpen(false)
    onClose()
  }, [onClose])

  const cancel = useCallback(() => setConfirmOpen(false), [])

  return { dirty, confirmOpen, markClean, requestClose, discard, cancel, blocker }
}
