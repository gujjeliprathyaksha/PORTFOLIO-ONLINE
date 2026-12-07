import { describe, expect, it } from 'vitest'
import { toPortfolioDto } from '../utils/portfolioDtos.js'

describe('toPortfolioDto', () => {
  it('keeps only documented project fields and challenge properties', () => {
    const dto = toPortfolioDto('project', {
      id: 'project-1',
      title: { en: 'Project' },
      slug: 'project',
      status: 'draft',
      isVisible: false,
      order: 4,
      createdAt: '2026-01-01',
      challenges: [{ challenge: 'Slow page', solution: 'Optimize assets', id: 'nested-id' }],
    })

    expect(dto).toEqual({
      title: { en: 'Project' },
      slug: 'project',
      status: 'draft',
      challenges: [{ challenge: 'Slow page', solution: 'Optimize assets' }],
    })
  })

  it('keeps only documented profile and social-link fields', () => {
    expect(toPortfolioDto('profile', {
      fullName: 'Sample Person',
      email: 'person@example.com',
      createdAt: '2026-01-01',
      socialLinks: [{ platform: 'github', url: 'https://github.com/sample', label: 'GitHub', id: 'link-1' }],
    })).toEqual({
      fullName: 'Sample Person',
      email: 'person@example.com',
      socialLinks: [{ platform: 'github', url: 'https://github.com/sample', label: 'GitHub' }],
    })
  })

  it('rejects unknown resources and non-object input', () => {
    expect(() => toPortfolioDto('testimonials', {})).toThrow('Unsupported portfolio resource')
    expect(() => toPortfolioDto('skill', null)).toThrow('values must be an object')
  })
})
