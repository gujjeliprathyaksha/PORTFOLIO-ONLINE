import { http, unwrap } from './http.js'

export async function getProjects(params = {}) {
  const response = await http.get('/projects', { params })
  return unwrap(response)
}

export async function getProject(slug) {
  const response = await http.get(`/projects/${encodeURIComponent(slug)}`)
  return unwrap(response)
}

export function buildProjectQuery(params = {}) {
  const search = new URLSearchParams()
  Object.entries(params).forEach(([key, value]) => {
    if (value !== '' && value !== null && value !== undefined && value !== false) {
      search.set(key, String(value))
    }
  })
  return search.toString()
}

export async function getAdminProjects(params = {}) {
  const response = await http.get('/admin/projects', { params })
  return unwrap(response)
}

export async function getAdminProject(id) {
  const response = await http.get(`/admin/projects/${encodeURIComponent(id)}`)
  return unwrap(response)
}

export async function createProject(payload) {
  const response = await http.post('/admin/projects', payload)
  return unwrap(response)
}

export async function updateProject(id, payload) {
  const response = await http.put(`/admin/projects/${encodeURIComponent(id)}`, payload)
  return unwrap(response)
}

export async function deleteProject(id) {
  const response = await http.delete(`/admin/projects/${encodeURIComponent(id)}`)
  return unwrap(response)
}

export async function setProjectVisibility(id, isVisible) {
  const response = await http.patch(`/admin/projects/${encodeURIComponent(id)}/visibility`, { isVisible })
  return unwrap(response)
}
