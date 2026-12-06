import { http, unwrap } from './http.js'

export async function getCareer(params = {}) {
  const response = await http.get('/career', { params })
  return unwrap(response)
}
export async function getAdminCareer(params = {}) {
  const response = await http.get('/admin/career', { params })
  return unwrap(response)
}
export async function createCareer(payload) {
  const response = await http.post('/admin/career', payload)
  return unwrap(response)
}
export async function updateCareer(id, payload) {
  const response = await http.put(`/admin/career/${encodeURIComponent(id)}`, payload)
  return unwrap(response)
}
export async function deleteCareer(id) {
  const response = await http.delete(`/admin/career/${encodeURIComponent(id)}`)
  return unwrap(response)
}
export async function setCareerVisibility(id, isVisible) {
  const response = await http.patch(`/admin/career/${encodeURIComponent(id)}/visibility`, { isVisible })
  return unwrap(response)
}
export async function reorderCareer(items) {
  const response = await http.patch('/admin/career/reorder', { items })
  return unwrap(response)
}
