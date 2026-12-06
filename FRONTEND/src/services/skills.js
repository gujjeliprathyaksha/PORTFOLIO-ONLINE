import { http, unwrap } from './http.js'

export async function getSkills(params = {}) {
  const response = await http.get('/skills', { params })
  return unwrap(response)
}

export async function getAdminSkills(params = {}) {
  const response = await http.get('/admin/skills', { params })
  return unwrap(response)
}

export async function createSkill(payload) {
  const response = await http.post('/admin/skills', payload)
  return unwrap(response)
}

export async function updateSkill(id, payload) {
  const response = await http.put(`/admin/skills/${encodeURIComponent(id)}`, payload)
  return unwrap(response)
}

export async function deleteSkill(id) {
  const response = await http.delete(`/admin/skills/${encodeURIComponent(id)}`)
  return unwrap(response)
}

export async function setSkillVisibility(id, isVisible) {
  const response = await http.patch(`/admin/skills/${encodeURIComponent(id)}/visibility`, { isVisible })
  return unwrap(response)
}

export async function reorderSkills(items) {
  const response = await http.patch('/admin/skills/reorder', { items })
  return unwrap(response)
}
