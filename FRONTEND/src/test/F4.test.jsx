import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { formatEducationGrade, formatEndYear, validateEducationYears, isHttpUrl } from '../utils/education.js'
import CertificatesSection from '../components/public/CertificatesSection.jsx'

vi.mock('../context/LanguageContext.jsx', () => ({
  useLanguage: () => ({ l: (field) => typeof field === 'object' ? field.en : field }),
}))
describe('F-4 education and certificates', () => {
  it('formats CGPA, percentage and grade values', () => {
    expect(formatEducationGrade('8.9', 'CGPA')).toBe('CGPA 8.9')
    expect(formatEducationGrade(92, 'percentage')).toBe('92%')
    expect(formatEducationGrade('A+', 'grade')).toBe('A+')
  })

  it('renders Present and validates year order', () => {
    expect(formatEndYear(null)).toBe('Present')
    expect(validateEducationYears(2025, 2024)).toContain('before')
    expect(validateEducationYears(2024, null)).toBe('')
  })

  it('accepts only HTTP and HTTPS links', () => {
    expect(isHttpUrl('https://example.com')).toBe(true)
    expect(isHttpUrl('javascript:alert(1)')).toBe(false)
  })

  it('certificate modal exposes links without a verified claim', async () => {
    render(<CertificatesSection />)
    await screen.findByText('Sample React Certificate')
    await userEvent.click(screen.getByText('Sample React Certificate'))
    expect(await screen.findByText(/Verify link/)).toBeInTheDocument()
    expect(await screen.findByText(/Download/)).toBeInTheDocument()
  })
})
