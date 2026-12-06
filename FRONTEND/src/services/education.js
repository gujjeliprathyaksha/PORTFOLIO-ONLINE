import { http, unwrap } from './http.js'

export async function getEducation(params = {}) {
  const response = await http.get('/education', { params })
  return unwrap(response)
}
export async function getAdminEducation(params = {}) {
  const response = await http.get('/admin/education', { params })
  return unwrap(response)
}
export async function createEducation(payload) {
  const response = await http.post('/admin/education', payload)
  return unwrap(response)
}
export async function updateEducation(id, payload) {
  const response = await http.put(`/admin/education/${encodeURIComponent(id)}`, payload)
  return unwrap(response)
}
export async function deleteEducation(id) {
  const response = await http.delete(`/admin/education/${encodeURIComponent(id)}`)
  return unwrap(response)
}
export async function setEducationVisibility(id, isVisible) {
  const response = await http.patch(`/admin/education/${encodeURIComponent(id)}/visibility`, { isVisible })
  return unwrap(response)
}
export async function reorderEducation(items) {
  const response = await http.patch('/admin/education/reorder', { items })
  return unwrap(response)
}
