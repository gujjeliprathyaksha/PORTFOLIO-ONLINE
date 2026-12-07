import { describe, expect, it } from 'vitest'
import {
  sanitizePublicProfile,
  sanitizePublicRecord,
  sanitizePublicRecords,
} from '../utils/publicPortfolio.js'

describe('public portfolio response allowlists', () => {
  it('keeps only documented profile fields and safe social URLs', () => {
    const profile = sanitizePublicProfile({
      fullName: 'Sample Person',
      headline: { en: 'Engineer', internal: 'private' },
      summary: { en: 'Public summary', adminNote: 'private' },
      email: 'person@example.com',
      phone: '+1 555 123 4567',
      socialLinks: [
        { platform: 'github', url: 'https://github.com/sample', label: 'GitHub', token: 'private' },
        { platform: 'website', url: 'javascript:alert(1)', label: 'Unsafe' },
      ],
      privateNotes: 'must not escape the allowlist',
    })

    expect(profile).toMatchObject({
      fullName: 'Sample Person',
      headline: { en: 'Engineer' },
      summary: { en: 'Public summary' },
      email: 'person@example.com',
      phone: '+1 555 123 4567',
      socialLinks: [{ platform: 'github', url: 'https://github.com/sample', label: 'GitHub' }],
    })
    expect(profile).not.toHaveProperty('privateNotes')
    expect(profile.socialLinks[0]).not.toHaveProperty('token')
  })

  it('excludes hidden and unpublished projects and strips undocumented fields', () => {
    const projects = sanitizePublicRecords('project', [
      { id: 'public', title: 'Public project', status: 'published', isVisible: true, internalNotes: 'private' },
      { id: 'draft', title: 'Draft project', status: 'draft', isVisible: true },
      { id: 'hidden', title: 'Hidden project', status: 'published', isVisible: false },
    ])

    expect(projects).toHaveLength(1)
    expect(projects[0]).toMatchObject({ id: 'public', title: 'Public project', status: 'published' })
    expect(projects[0]).not.toHaveProperty('internalNotes')
    expect(sanitizePublicRecord('project', { status: 'draft', isVisible: true })).toBeNull()
  })
})
