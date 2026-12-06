import { http, unwrap } from './http.js'

export async function getAdmins(params = {}) {
  const response = await http.get('/admin/admins', { params })
  return unwrap(response)
}

export async function createAdmin(payload) {
  const response = await http.post('/admin/admins', payload)
  return unwrap(response)
}

export async function updateAdminStatus(id) {
  const response = await http.patch(`/admin/admins/${encodeURIComponent(id)}/status`)
  return unwrap(response)
}
