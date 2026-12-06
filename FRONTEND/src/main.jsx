import React from 'react'
import ReactDOM from 'react-dom/client'
import { HelmetProvider } from 'react-helmet-async'
import { RouterProvider } from 'react-router-dom'
import { Toaster } from 'react-hot-toast'
import AppErrorBoundary from './components/AppErrorBoundary.jsx'
import { AuthProvider } from './context/AuthContext.jsx'
import { LanguageProvider } from './context/LanguageContext.jsx'
import { SettingsProvider, useSettings } from './context/SettingsContext.jsx'
import { ThemeProvider } from './context/ThemeContext.jsx'
import { SocketProvider } from './context/SocketContext.jsx'
import { router } from './routes/router.jsx'
import './styles/index.css'

function ThemeBridge({ children }) {
  const { settings } = useSettings()
  return <ThemeProvider settings={settings}>{children}</ThemeProvider>
}

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <HelmetProvider>
      <AppErrorBoundary>
        <SettingsProvider>
          <LanguageProvider>
            <ThemeBridge>
              <AuthProvider>
                <SocketProvider>
                  <RouterProvider router={router} />
                  <div aria-live="polite" aria-atomic="false"><Toaster position="top-right" /></div>
                </SocketProvider>
              </AuthProvider>
            </ThemeBridge>
          </LanguageProvider>
        </SettingsProvider>
      </AppErrorBoundary>
    </HelmetProvider>
  </React.StrictMode>,
)
