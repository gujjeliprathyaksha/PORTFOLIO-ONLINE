import { describe, expect, it } from 'vitest'
import { normalizeSocialLinks } from '../utils/socialLinks.js'

describe('manual social profile links', () => {
  it('normalizes LinkedIn profile URLs and email links', () => {
    expect(normalizeSocialLinks([
      { platform: 'linkedin', url: 'linkedin.com/in/example?trk=profile', label: '' },
      { platform: 'mail', url: 'mailto:person@example.com', label: '' },
    ])).toEqual({
      links: [
        { platform: 'linkedin', url: 'https://www.linkedin.com/in/example', label: 'LinkedIn' },
        { platform: 'mail', url: 'mailto:person@example.com', label: 'Email' },
      ],
      errors: [],
    })
  })

  it('rejects unsafe and duplicate profile URLs and requires a label for custom accounts', () => {
    const result = normalizeSocialLinks([
      { platform: 'github', url: 'javascript:alert(1)', label: 'GitHub' },
      { platform: 'github', url: 'https://github.com/person', label: 'GitHub' },
      { platform: 'github', url: 'https://github.com/person', label: 'GitHub' },
      { platform: 'custom', url: 'https://example.com', label: '' },
    ])

    expect(result.links).toEqual([{ platform: 'github', url: 'https://github.com/person', label: 'GitHub' }])
    expect(result.errors.map((item) => item.error)).toEqual([
      'social.urlInvalid',
      'social.duplicateLink',
      'social.customLabelRequired',
    ])
  })
})
