import { KeyRound, ShieldCheck } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Badge, Card } from '../../components/ui/UI.jsx'
import { useAuth } from '../../context/AuthContext.jsx'

export default function SecurityPage() {
  const { admin } = useAuth()

  return (
    <main>
      <p className="eyebrow">Account protection</p>
      <h1 className="mt-2 page-title">Security</h1>
      <p className="mt-3 max-w-3xl text-sm leading-6 text-muted">
        Review the signed-in account and use the password-change flow supported by the authentication API.
      </p>

      <Card className="mt-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-start gap-3">
            <span className="grid h-11 w-11 place-items-center rounded-control bg-accent/10 text-accent"><ShieldCheck size={21} aria-hidden="true" /></span>
            <div>
              <h2 className="font-semibold">Signed-in account</h2>
              <p className="mt-1 text-sm text-muted">{admin?.name || 'Name unavailable'}</p>
              <p className="text-sm text-muted">{admin?.email || 'Account email unavailable'}</p>
            </div>
          </div>
          {admin?.role ? <Badge tone="neutral">{admin.role}</Badge> : null}
        </div>
        <Link to="/admin/change-password" className="mt-5 inline-flex min-h-11 items-center gap-2 rounded-control bg-accent px-4 py-2 text-sm font-semibold text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-background">
          <KeyRound size={16} aria-hidden="true" />Change password
        </Link>
      </Card>

      <Card className="mt-5">
        <div className="flex items-center justify-between gap-3">
          <h2 className="font-semibold">Additional security controls</h2>
          <Badge tone="warning">Not supported</Badge>
        </div>
        <p className="mt-2 text-sm leading-6 text-muted">
          OTP verification, active-session listing, and remote session revocation are not provided by the current API contract, so no controls are shown for them.
        </p>
      </Card>
    </main>
  )
}
