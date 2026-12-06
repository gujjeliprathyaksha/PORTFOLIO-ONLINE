import { Link } from 'react-router-dom'
import { Button, Card } from '../components/ui/UI.jsx'
import { useDocumentTitle } from '../hooks/useDocumentTitle.js'
import { t } from '../i18n'

export default function NotFoundPage() {
  useDocumentTitle(t('page.notFound'))
  return (
    <main className="page-shell grid min-h-[calc(100vh-4rem)] place-items-center">
      <Card className="text-center"><p className="text-6xl font-bold text-accent">404</p><h1 className="mt-4 text-2xl font-bold">{t('page.notFound')}</h1><Link to="/" className="mt-6 inline-flex"><Button>{t('nav.welcome')}</Button></Link></Card>
    </main>
  )
}
