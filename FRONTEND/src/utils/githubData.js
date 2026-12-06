function text(value) {
  return typeof value === 'string' ? value.trim() : ''
}

function nonNegativeNumber(value) {
  return Number.isFinite(value) && value >= 0 ? value : undefined
}

function safeHttpUrl(value, githubOnly = false) {
  if (typeof value !== 'string') return ''
  try {
    const url = new URL(value)
    if (url.protocol !== 'https:' && url.protocol !== 'http:') return ''
    if (githubOnly && url.hostname.toLowerCase() !== 'github.com') return ''
    return url.href
  } catch {
    return ''
  }
}

export function sanitizeGithubProfile(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null
  return {
    name: text(value.name),
    avatarUrl: safeHttpUrl(value.avatarUrl),
    followers: nonNegativeNumber(value.followers),
    publicRepos: nonNegativeNumber(value.publicRepos),
  }
}

export function sanitizeGithubRepos(value) {
  if (!Array.isArray(value)) return []
  return value
    .filter((repo) => repo && typeof repo === 'object' && !Array.isArray(repo))
    .map((repo) => ({
      id: typeof repo.id === 'string' || typeof repo.id === 'number' ? String(repo.id) : '',
      name: text(repo.name),
      description: text(repo.description),
      language: text(repo.language),
      stars: nonNegativeNumber(repo.stars),
      forks: nonNegativeNumber(repo.forks),
      updatedAt: text(repo.updatedAt),
      url: safeHttpUrl(repo.url, true),
    }))
    .filter((repo) => repo.name)
}

export function filterGithubRepos(repositories, search) {
  const query = text(search).toLowerCase()
  if (!query) return repositories
  return repositories.filter((repo) => (
    `${repo.name} ${repo.description} ${repo.language}`.toLowerCase().includes(query)
  ))
}

export function githubRepoKey(repo) {
  return repo.id || repo.url || repo.name
}
