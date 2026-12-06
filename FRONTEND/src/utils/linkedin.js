export function normalizeLinkedInProfileUrl(value) {
  const input = typeof value === 'string' ? value.trim() : ''
  if (!input) return { url: '', error: '' }

  const candidate = /^https?:\/\//i.test(input) ? input : `https://${input}`
  try {
    const parsed = new URL(candidate)
    const host = parsed.hostname.toLowerCase()
    const path = parsed.pathname.split('/').filter(Boolean)
    const validHost = host === 'linkedin.com' || host === 'www.linkedin.com'
    const validPath = path.length === 2 && path[0].toLowerCase() === 'in' && Boolean(path[1])
    if (
      !validHost ||
      !['http:', 'https:'].includes(parsed.protocol) ||
      parsed.username ||
      parsed.password ||
      parsed.port ||
      !validPath
    ) {
      return { url: '', error: 'linkedin.urlInvalid' }
    }

    return { url: `https://www.linkedin.com/in/${path[1]}`, error: '' }
  } catch {
    return { url: '', error: 'linkedin.urlInvalid' }
  }
}
