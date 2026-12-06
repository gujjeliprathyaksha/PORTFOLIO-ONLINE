import { normalizeLinkedInProfileUrl } from './linkedin.js'

export const socialPlatforms = [
  { value: 'github', label: 'GitHub' },
  { value: 'linkedin', label: 'LinkedIn' },
  { value: 'instagram', label: 'Instagram' },
  { value: 'youtube', label: 'YouTube' },
  { value: 'facebook', label: 'Facebook' },
  { value: 'x', label: 'X' },
  { value: 'behance', label: 'Behance' },
  { value: 'dribbble', label: 'Dribbble' },
  { value: 'medium', label: 'Medium' },
  { value: 'stackoverflow', label: 'Stack Overflow' },
  { value: 'leetcode', label: 'LeetCode' },
  { value: 'hackerrank', label: 'HackerRank' },
  { value: 'codechef', label: 'CodeChef' },
  { value: 'website', label: 'Personal website' },
  { value: 'mail', label: 'Email' },
  { value: 'custom', label: 'Custom' },
]

const platformLabels = new Map(socialPlatforms.map(({ value, label }) => [value, label]))
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

function isBlank(link) {
  return !link?.url?.trim() && !link?.label?.trim()
}

function normalizeLink(link, index) {
  const platform = typeof link?.platform === 'string' ? link.platform.trim().toLowerCase() : ''
  const label = typeof link?.label === 'string' ? link.label.trim() : ''
  const rawUrl = typeof link?.url === 'string' ? link.url.trim() : ''

  if (!platform || !rawUrl) return { error: 'social.linkRequired', index }
  if (platform === 'custom' && !label) return { error: 'social.customLabelRequired', index }

  if (platform === 'linkedin') {
    const result = normalizeLinkedInProfileUrl(rawUrl)
    if (result.error) return { error: result.error, index }
    return {
      link: { platform, url: result.url, label: label || 'LinkedIn' },
      index,
    }
  }

  if (platform === 'mail') {
    const email = rawUrl.replace(/^mailto:/i, '')
    if (!emailPattern.test(email)) return { error: 'social.emailInvalid', index }
    return { link: { platform, url: `mailto:${email}`, label: label || 'Email' }, index }
  }

  let url
  try {
    url = new URL(rawUrl)
  } catch {
    return { error: 'social.urlInvalid', index }
  }
  if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password) {
    return { error: 'social.urlInvalid', index }
  }

  return {
    link: { platform, url: url.href, label: label || platformLabels.get(platform) || platform },
    index,
  }
}

export function normalizeSocialLinks(value) {
  if (!Array.isArray(value)) return { links: [], errors: [] }

  const links = []
  const errors = []
  const seen = new Set()
  value.forEach((item, index) => {
    if (isBlank(item)) return
    const result = normalizeLink(item, index)
    if (result.error) {
      errors.push(result)
      return
    }
    const key = `${result.link.platform}:${result.link.url.toLowerCase()}`
    if (seen.has(key)) {
      errors.push({ error: 'social.duplicateLink', index })
      return
    }
    seen.add(key)
    links.push(result.link)
  })

  return { links, errors }
}
