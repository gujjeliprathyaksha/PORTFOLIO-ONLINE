import { http, unwrap } from './http.js'

export async function getActiveResume() {
  const response = await http.get('/resume')
  return unwrap(response)
}

export async function generateResume(template) {
  const response = await http.get('/resume/generate', {
    params: { template },
    responseType: 'blob',
  })
  return response.data
}

export async function getAdminResumes() {
  const response = await http.get('/admin/resumes')
  return unwrap(response)
}

export async function createResume(payload) {
  const response = await http.post('/admin/resumes', payload)
  return unwrap(response)
}

export async function activateResume(id) {
  const response = await http.patch(`/admin/resumes/${encodeURIComponent(id)}/activate`)
  return unwrap(response)
}

export async function deleteResume(id) {
  const response = await http.delete(`/admin/resumes/${encodeURIComponent(id)}`)
  return unwrap(response)
}
