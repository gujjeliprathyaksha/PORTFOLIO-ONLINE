import { http, unwrap } from './http.js'

export async function getJobApplications(params = {}) {
  const response = await http.get('/admin/job-applications', { params })
  return unwrap(response)
}

export async function createJobApplication(payload) {
  const response = await http.post('/admin/job-applications', payload)
  return unwrap(response)
}

export async function getJobApplication(id) {
  const response = await http.get(`/admin/job-applications/${encodeURIComponent(id)}`)
  return unwrap(response)
}

export async function updateJobApplication(id, payload) {
  const response = await http.patch(`/admin/job-applications/${encodeURIComponent(id)}`, payload)
  return unwrap(response)
}

export async function transitionJobApplication(id, payload) {
  const response = await http.patch(`/admin/job-applications/${encodeURIComponent(id)}/status`, payload)
  return unwrap(response)
}

export async function deleteJobApplication(id) {
  const response = await http.delete(`/admin/job-applications/${encodeURIComponent(id)}`)
  return unwrap(response)
}

export async function exportJobApplicationsCsv() {
  return http.get('/admin/job-applications/export.csv', {
    responseType: 'blob',
  })
}
