import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { getPublicSettings } from '../services/settings.js'
import { normaliseError } from '../services/http.js'

const SettingsContext = createContext(null)
let settingsPromise = null
let settingsRevision = 0
const publicSettingKeys = ['siteTitle', 'theme', 'languages', 'features', 'resumeOptions']

export function SettingsProvider({ children }) {
  const [settings, setSettings] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  const applySavedSettings = useCallback((savedSettings) => {
    const publicSettings = Object.fromEntries(
      publicSettingKeys
        .filter((key) => Object.prototype.hasOwnProperty.call(savedSettings, key))
        .map((key) => [key, savedSettings[key]]),
    )
    settingsRevision += 1
    const updated = { ...(settings || {}), ...publicSettings }
    settingsPromise = Promise.resolve({ data: updated })
    setSettings(updated)
    setError(null)
  }, [settings])

  const loadSettings = useCallback(async (force = false) => {
    setLoading(true)
    setError(null)
    const revision = settingsRevision
    if (force || !settingsPromise) settingsPromise = getPublicSettings()
    try {
      const result = await settingsPromise
      if (revision === settingsRevision) setSettings(result.data)
    } catch (requestError) {
      if (revision === settingsRevision) {
        setSettings(null)
        setError(normaliseError(requestError).message)
        settingsPromise = null
      }
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void loadSettings()
  }, [loadSettings])

  const value = useMemo(() => ({
    settings,
    loading,
    error,
    retry: () => loadSettings(true),
    applySavedSettings,
  }), [settings, loading, error, loadSettings, applySavedSettings])
  return <SettingsContext.Provider value={value}>{children}</SettingsContext.Provider>
}

export function useSettings() {
  const context = useContext(SettingsContext)
  if (!context) throw new Error('useSettings must be used inside SettingsProvider')
  return context
}
