import React from 'react'
import { ErrorState } from './ui/UI.jsx'
import { t } from '../i18n'

export default class AppErrorBoundary extends React.Component {
  state = { error: null }

  static getDerivedStateFromError(error) {
    return { error }
  }

  componentDidCatch(error, info) {
    console.error('Application error', error, info)
  }

  render() {
    if (this.state.error) {
      return (
        <main className="grid min-h-screen place-items-center p-6">
          <div className="w-full max-w-xl">
            <ErrorState message={t('error.boundary')} onRetry={() => window.location.reload()} />
          </div>
        </main>
      )
    }
    return this.props.children
  }
}
