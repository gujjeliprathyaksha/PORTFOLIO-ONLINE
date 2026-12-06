import { createContext, useContext, useEffect, useMemo, useState } from 'react'

const ThemeContext = createContext(null)

export function ThemeProvider({ children, settings }) {
  const [theme, setThemeState] = useState(() => localStorage.getItem('pf_theme') || settings?.theme?.defaultMode || 'dark')
  const [textSize, setTextSizeState] = useState(() => localStorage.getItem('pf_textsize') || 'A')

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark')
    document.documentElement.classList.toggle('light', theme !== 'dark')
    localStorage.setItem('pf_theme', theme)
  }, [theme])

  useEffect(() => {
    const size = textSize === 'A-' ? '14px' : textSize === 'A+' ? '18px' : '16px'
    document.documentElement.style.fontSize = size
    localStorage.setItem('pf_textsize', textSize)
  }, [textSize])

  useEffect(() => {
    const accent = settings?.theme?.accentColor
    if (accent) document.documentElement.style.setProperty('--accent', accent)
  }, [settings])

  const setTheme = (nextTheme) => setThemeState(nextTheme === 'dark' ? 'dark' : 'light')
  const setTextSize = (nextSize) => setTextSizeState(['A-', 'A', 'A+'].includes(nextSize) ? nextSize : 'A')
  const value = useMemo(() => ({ theme, setTheme, textSize, setTextSize }), [theme, textSize])
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
}

export function useTheme() {
  const context = useContext(ThemeContext)
  if (!context) throw new Error('useTheme must be used inside ThemeProvider')
  return context
}
