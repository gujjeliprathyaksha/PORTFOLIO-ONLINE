import { http, unwrap } from './http.js'

export async function getExperience(params = {}) {
  const response = await http.get('/experience', { params })
  return unwrap(response)
}
export async function getAdminExperience(params = {}) {
  const response = await http.get('/admin/experience', { params })
  return unwrap(response)
}
export async function createExperience(payload) {
  const response = await http.post('/admin/experience', payload)
  return unwrap(response)
}
export async function updateExperience(id, payload) {
  const response = await http.put(`/admin/experience/${encodeURIComponent(id)}`, payload)
  return unwrap(response)
}
export async function deleteExperience(id) {
  const response = await http.delete(`/admin/experience/${encodeURIComponent(id)}`)
  return unwrap(response)
}
export async function setExperienceVisibility(id, isVisible) {
  const response = await http.patch(`/admin/experience/${encodeURIComponent(id)}/visibility`, { isVisible })
  return unwrap(response)
}
export async function reorderExperience(items) {
  const response = await http.patch('/admin/experience/reorder', { items })
  return unwrap(response)
}
