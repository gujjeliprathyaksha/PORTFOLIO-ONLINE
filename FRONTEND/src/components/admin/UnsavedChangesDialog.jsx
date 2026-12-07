import { ConfirmDialog } from '../ui/UI.jsx'
import { t } from '../../i18n'

export default function UnsavedChangesDialog({ open, onClose, onDiscard }) {
  return (
    <ConfirmDialog
      open={open}
      title={t('admin.unsaved')}
      message="Your edits have not been saved. Discard them?"
      confirmLabel="Discard"
      onClose={onClose}
      onConfirm={onDiscard}
    />
  )
}
