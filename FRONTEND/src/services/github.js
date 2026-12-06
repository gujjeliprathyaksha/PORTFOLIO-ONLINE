import { http, unwrap } from './http.js'

export async function getGithubProfile() {
  const response = await http.get('/github/profile')
  return unwrap(response)
}

export async function getGithubRepos() {
  const response = await http.get('/github/repos')
  return unwrap(response)
}
