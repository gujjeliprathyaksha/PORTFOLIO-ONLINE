import { useDocumentTitle } from '../hooks/useDocumentTitle.js'
import { Card } from '../components/ui/UI.jsx'
import { t } from '../i18n'

export default function PlaceholderPage({ title, description }) {
  useDocumentTitle(title)
  return (
    <main className="page-shell">
      <Card className="max-w-3xl">
        <p className="mb-2 text-sm font-semibold text-accent">{t('welcome.eyebrow')}</p>
        <h1 className="page-title">{title}</h1>
        {description ? <p className="mt-3 text-muted">{description}</p> : null}
      </Card>
    </main>
  )
}
