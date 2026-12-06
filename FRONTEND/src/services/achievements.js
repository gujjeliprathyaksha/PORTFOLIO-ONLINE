import { http, unwrap } from './http.js'

export async function getAchievements(params = {}) {
  const response = await http.get('/achievements', { params })
  return unwrap(response)
}
export async function getAdminAchievements(params = {}) {
  const response = await http.get('/admin/achievements', { params })
  return unwrap(response)
}
export async function createAchievement(payload) {
  const response = await http.post('/admin/achievements', payload)
  return unwrap(response)
}
export async function updateAchievement(id, payload) {
  const response = await http.put(`/admin/achievements/${encodeURIComponent(id)}`, payload)
  return unwrap(response)
}
export async function deleteAchievement(id) {
  const response = await http.delete(`/admin/achievements/${encodeURIComponent(id)}`)
  return unwrap(response)
}
export async function setAchievementVisibility(id, isVisible) {
  const response = await http.patch(`/admin/achievements/${encodeURIComponent(id)}/visibility`, { isVisible })
  return unwrap(response)
}
export async function reorderAchievements(items) {
  const response = await http.patch('/admin/achievements/reorder', { items })
  return unwrap(response)
}
