import { http, unwrap } from './http.js'

export async function getContentVersions(params = {}) {
  const response = await http.get('/admin/content-versions', { params })
  return unwrap(response)
}

export async function getContentVersion(id) {
  const response = await http.get(`/admin/content-versions/${encodeURIComponent(id)}`)
  return unwrap(response)
}

export async function compareContentVersions(a, b) {
  const response = await http.get('/admin/content-versions/compare', { params: { a, b } })
  return unwrap(response)
}

export async function restoreContentVersion(id) {
  const response = await http.post(`/admin/content-versions/${encodeURIComponent(id)}/restore`)
  return unwrap(response)
}
