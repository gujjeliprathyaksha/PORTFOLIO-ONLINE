import { http, unwrap } from './http.js'

export async function getGithubProfile() {
  const response = await http.get('/github/profile')
  return unwrap(response)
}

export async function getGithubRepos() {
  const response = await http.get('/github/repos')
  return unwrap(response)
}

export async function getGithubReadmePreview(owner, repo) {
  const response = await http.get(
    `/github/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/readme-preview`,
  )
  return unwrap(response)
}

export async function getAdminGithubConnection() {
  const response = await http.get('/admin/github/connection')
  return unwrap(response)
}

export async function configureAdminGithubConnection(username) {
  const response = await http.put('/admin/github/connection', { username })
  return unwrap(response)
}

export async function getAdminGithubRepos(params = {}) {
  const response = await http.get('/admin/github/repos', { params })
  return unwrap(response)
}

export async function selectAdminGithubRepos(repositories) {
  const response = await http.put('/admin/github/repos/selection', { repositories })
  return unwrap(response)
}

export async function refreshAdminGithubRepos() {
  const response = await http.post('/admin/github/refresh')
  return unwrap(response)
}

export async function importAdminGithubRepo(name) {
  const response = await http.post(
    `/admin/github/repos/${encodeURIComponent(name)}/import`,
  )
  return unwrap(response)
}
