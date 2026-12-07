import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { ThemeProvider, useTheme } from '../context/ThemeContext.jsx'

function ThemeProbe() {
  const { theme, setTheme } = useTheme()
  return <button onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}>{theme}</button>
}

afterEach(() => {
  localStorage.removeItem('pf_theme')
  document.documentElement.classList.remove('dark', 'light')
  document.documentElement.style.removeProperty('--accent')
  document.documentElement.style.removeProperty('--on-accent')
  document.documentElement.style.removeProperty('font-size')
})

describe('ThemeProvider', () => {
  it('applies saved defaults and accessible accent tokens when no local choice exists', async () => {
    const { rerender } = render(
      <ThemeProvider settings={{ theme: { defaultMode: 'dark', accentColor: '129 140 248' } }}>
        <ThemeProbe />
      </ThemeProvider>,
    )
    await waitFor(() => expect(document.documentElement).toHaveClass('dark'))
    expect(document.documentElement.style.getPropertyValue('--accent')).not.toBe('')

    rerender(
      <ThemeProvider settings={{ theme: { defaultMode: 'light', accentColor: '0 85 170' } }}>
        <ThemeProbe />
      </ThemeProvider>,
    )
    await waitFor(() => expect(document.documentElement).toHaveClass('light'))
    expect(screen.getByRole('button', { name: 'light' })).toBeInTheDocument()
  })

  it('preserves a visitor-selected local mode over the saved default', async () => {
    localStorage.setItem('pf_theme', 'light')
    render(
      <ThemeProvider settings={{ theme: { defaultMode: 'dark', accentColor: '129 140 248' } }}>
        <ThemeProbe />
      </ThemeProvider>,
    )

    await waitFor(() => expect(document.documentElement).toHaveClass('light'))
    fireEvent.click(screen.getByRole('button', { name: 'light' }))
    expect(localStorage.getItem('pf_theme')).toBe('dark')
    expect(screen.getByRole('button', { name: 'dark' })).toBeInTheDocument()
  })
})
