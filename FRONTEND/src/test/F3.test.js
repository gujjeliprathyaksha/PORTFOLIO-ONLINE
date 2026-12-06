import { describe, expect, it } from 'vitest'
import { validateUploadFile } from '../components/uploads/ImageUploader.jsx'
import { buildProjectQuery } from '../services/projects.js'
import { getNextLightboxIndex } from '../pages/ProjectDetailPage.jsx'

describe('F-3 project and upload helpers', () => {
  it('rejects wrong image type and oversized images', () => {
    expect(validateUploadFile({ type: 'text/plain', size: 100 })).not.toBe('')
    expect(validateUploadFile({ type: 'image/png', size: 6 * 1024 * 1024 })).not.toBe('')
  })

  it('accepts valid image and PDF files', () => {
    expect(validateUploadFile({ type: 'image/jpeg', size: 1024 })).toBe('')
    expect(validateUploadFile({ type: 'application/pdf', size: 1024 }, 'pdf')).toBe('')
  })

  it('builds shareable project query strings', () => {
    expect(buildProjectQuery({ search: 'AI', category: 'web', tag: 'React', featured: true, page: 2 }))
      .toBe('search=AI&category=web&tag=React&featured=true&page=2')
  })

  it('wraps lightbox arrows and handles escape index helper', () => {
    expect(getNextLightboxIndex(0, -1, 3)).toBe(2)
    expect(getNextLightboxIndex(2, 1, 3)).toBe(0)
  })
})
