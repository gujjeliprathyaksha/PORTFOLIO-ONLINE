import { createContext, useContext, useEffect, useMemo, useState } from 'react'
import { getPublicSettings } from '../services/settings.js'

const SettingsContext = createContext(null)
let settingsPromise = null

export function SettingsProvider({ children }) {
  const [settings, setSettings] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let active = true
    settingsPromise ||= getPublicSettings()
    settingsPromise.then((result) => {
      if (active) setSettings(result.data)
    }).catch(() => {
      if (active) setSettings({
        languages: { enabled: ['en', 'te', 'hi'], default: 'en' },
        theme: { defaultMode: 'dark', accentColor: '129 140 248' },
        features: { blog: true, terminal: true, voice: true, github: true, aiAssistant: true },
        siteTitle: 'Sample Developer',
      })
    }).finally(() => {
      if (active) setLoading(false)
    })
    return () => { active = false }
  }, [])

  const value = useMemo(() => ({ settings, loading }), [settings, loading])
  return <SettingsContext.Provider value={value}>{children}</SettingsContext.Provider>
}

export function useSettings() {
  const context = useContext(SettingsContext)
  if (!context) throw new Error('useSettings must be used inside SettingsProvider')
  return context
}
