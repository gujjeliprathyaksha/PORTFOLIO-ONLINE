import UnsavedChangesDialog from './UnsavedChangesDialog.jsx'

export default function ModalUnsavedChanges({ guard }) {
  return (
    <>
      <UnsavedChangesDialog
        open={guard.confirmOpen}
        onClose={guard.cancel}
        onDiscard={guard.discard}
      />
      <UnsavedChangesDialog
        open={guard.blocker.state === 'blocked'}
        onClose={() => guard.blocker.reset()}
        onDiscard={() => guard.blocker.proceed()}
      />
    </>
  )
}
