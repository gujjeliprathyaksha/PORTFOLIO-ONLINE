import { http, unwrap } from './http.js'

export async function getPublicProfile() {
  const response = await http.get('/profile')
  return unwrap(response)
}

export async function getAdminProfile() {
  const response = await http.get('/admin/profile')
  return unwrap(response)
}

export async function updateAdminProfile(payload) {
  const response = await http.put('/admin/profile', payload)
  return unwrap(response)
}
