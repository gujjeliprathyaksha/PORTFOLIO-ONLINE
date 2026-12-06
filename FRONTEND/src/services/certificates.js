import { http, unwrap } from './http.js'

export async function getCertificates(params = {}) {
  const response = await http.get('/certificates', { params })
  return unwrap(response)
}
export async function getAdminCertificates(params = {}) {
  const response = await http.get('/admin/certificates', { params })
  return unwrap(response)
}
export async function createCertificate(payload) {
  const response = await http.post('/admin/certificates', payload)
  return unwrap(response)
}
export async function updateCertificate(id, payload) {
  const response = await http.put(`/admin/certificates/${encodeURIComponent(id)}`, payload)
  return unwrap(response)
}
export async function deleteCertificate(id) {
  const response = await http.delete(`/admin/certificates/${encodeURIComponent(id)}`)
  return unwrap(response)
}
export async function setCertificateVisibility(id, isVisible) {
  const response = await http.patch(`/admin/certificates/${encodeURIComponent(id)}/visibility`, { isVisible })
  return unwrap(response)
}
export async function reorderCertificates(items) {
  const response = await http.patch('/admin/certificates/reorder', { items })
  return unwrap(response)
}
