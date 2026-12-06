import { http, unwrap } from './http.js'

export async function getPublicSettings() {
  const response = await http.get('/settings/public')
  return unwrap(response)
}

export async function getAdminSettings() {
  const response = await http.get('/admin/settings')
  return unwrap(response)
}

export async function updateAdminSettings(payload) {
  const response = await http.put('/admin/settings', payload)
  return unwrap(response)
}
