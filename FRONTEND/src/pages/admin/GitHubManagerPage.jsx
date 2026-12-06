import { Github, ExternalLink } from 'lucide-react'
import { Link } from 'react-router-dom'
import GithubExplorer from '../../components/github/GithubExplorer.jsx'
import { Badge, Card } from '../../components/ui/UI.jsx'
import { useSettings } from '../../context/SettingsContext.jsx'

export default function GitHubManagerPage() {
  const { settings } = useSettings()
  const username = settings?.githubUsername || ''
  const enabled = settings?.features?.github === true && Boolean(username)

  return (
    <main>
      <div className="flex items-start gap-3">
        <span className="grid h-12 w-12 place-items-center rounded-control bg-accent/10 text-accent"><Github size={24} aria-hidden="true" /></span>
        <div>
          <p className="eyebrow">GitHub manager</p>
          <h1 className="mt-2 page-title">GitHub</h1>
          <p className="mt-3 max-w-3xl text-sm leading-6 text-muted">
            Repository browsing is read-only and uses the documented public GitHub endpoints. OAuth, repository import, sync history, and disconnect actions are not available in the API contract.
          </p>
        </div>
      </div>

      <Card className="mt-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-semibold">GitHub account status</h2>
            <p className="mt-1 text-sm text-muted">
              {enabled
                ? `Public data is configured for @${username}.`
                : 'No GitHub public-data configuration is available. Adding a profile URL does not connect an account or enable repository sync.'}
            </p>
          </div>
          <Badge tone={enabled ? 'success' : 'neutral'}>{enabled ? 'Public data enabled' : 'Not configured'}</Badge>
        </div>
        {!enabled ? (
          <Link to="/admin/connected-accounts" className="mt-4 inline-flex min-h-11 items-center gap-2 rounded-control border border-border px-4 py-2 text-sm font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent">
            Manage manual profile links <ExternalLink size={16} aria-hidden="true" />
          </Link>
        ) : null}
      </Card>

      {enabled ? (
        <div className="mt-6">
          <GithubExplorer enabled={enabled} username={username} title="Public profile and repositories" showIntegrationLimits />
        </div>
      ) : null}
    </main>
  )
}
