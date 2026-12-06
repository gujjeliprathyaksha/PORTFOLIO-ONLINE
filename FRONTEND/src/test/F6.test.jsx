import { render, screen } from '@testing-library/react'
import ReactMarkdown from 'react-markdown'
import { describe, expect, it, vi } from 'vitest'
import { createPdfBlobUrl, isResumeNotFound, revokeBlobUrl } from '../utils/blobUrl.js'
import { buildBlogQuery } from '../services/blogs.js'

describe('F-6 resume and blog', () => {
  it('creates and revokes generated PDF object URLs', () => {
    const create = vi.fn(() => 'blob:sample-resume')
    const revoke = vi.fn()
    vi.stubGlobal('URL', { createObjectURL: create, revokeObjectURL: revoke })
    const url = createPdfBlobUrl(new Blob(['pdf'], { type: 'application/pdf' }))
    expect(url).toBe('blob:sample-resume')
    revokeBlobUrl(url)
    expect(revoke).toHaveBeenCalledWith('blob:sample-resume')
    vi.unstubAllGlobals()
  })

  it('builds shareable blog filter queries', () => {
    expect(buildBlogQuery({ search: 'React', category: 'Engineering', tag: 'AI', page: 2 }))
      .toBe('search=React&category=Engineering&tag=AI&page=2')
  })

  it('recognizes a resume 404 without showing an error screen', () => {
    expect(isResumeNotFound({ status: 404, code: 'NOT_FOUND' })).toBe(true)
  })

  it('renders markdown without rendering raw HTML', () => {
    render(<ReactMarkdown skipHtml>{'# Sample\n\n<div>unsafe</div>\n\n**Safe**'}</ReactMarkdown>)
    expect(screen.getByText('Sample')).toBeInTheDocument()
    expect(screen.queryByText('unsafe')).not.toBeInTheDocument()
  })
})
