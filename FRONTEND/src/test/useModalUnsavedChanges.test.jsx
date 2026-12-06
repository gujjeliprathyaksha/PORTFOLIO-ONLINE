import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { useState } from 'react'
import { describe, expect, it } from 'vitest'
import { createMemoryRouter, RouterProvider } from 'react-router-dom'
import ModalUnsavedChanges from '../components/admin/ModalUnsavedChanges.jsx'
import { Button, Input, Modal } from '../components/ui/UI.jsx'
import { useModalUnsavedChanges } from '../hooks/useModalUnsavedChanges.js'

function EditorProbe() {
  const [open, setOpen] = useState(false)
  const [value, setValue] = useState('')
  const guard = useModalUnsavedChanges(open, { value }, () => setOpen(false))

  const openEditor = () => {
    setValue('')
    guard.markClean({ value: '' })
    setOpen(true)
  }

  return (
    <>
      <Button onClick={openEditor}>Open editor</Button>
      <Modal open={open} title="Editor" onClose={guard.requestClose}>
        <Input label="Draft text" value={value} onChange={(event) => setValue(event.target.value)} />
        <Button onClick={guard.requestClose}>Close editor</Button>
      </Modal>
      <ModalUnsavedChanges guard={guard} />
    </>
  )
}

describe('useModalUnsavedChanges', () => {
  it('asks before discarding an edited modal form', async () => {
    const router = createMemoryRouter([{ path: '/', element: <EditorProbe /> }])
    render(<RouterProvider router={router} />)

    fireEvent.click(screen.getByRole('button', { name: 'Open editor' }))
    fireEvent.change(screen.getByLabelText('Draft text'), { target: { value: 'Unsaved text' } })
    fireEvent.click(screen.getByRole('button', { name: 'Close editor' }))

    expect(screen.getByRole('heading', { name: 'You have unsaved changes' })).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Discard' }))
    await waitFor(() => {
      expect(screen.queryByRole('dialog', { name: 'Editor' })).not.toBeInTheDocument()
    })
  })
})
