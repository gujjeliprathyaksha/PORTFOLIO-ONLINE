import { useLocation } from 'react-router-dom'
import { Card } from '../../components/ui/UI.jsx'
import { t } from '../../i18n'

export default function ComingSoonPage() {
  const location = useLocation()
  const label = location.pathname.split('/').filter(Boolean).pop() || t('admin.dashboard')
  return (
    <main>
      <h1 className="page-title">{label.replaceAll('-', ' ')}</h1>
      <Card className="mt-6"><p className="font-semibold">{t('admin.comingSoon')}</p><p className="mt-2 text-muted">{t('admin.comingSoonBody')}</p></Card>
    </main>
  )
}
