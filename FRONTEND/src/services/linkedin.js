import { http, unwrap } from './http.js'

export async function previewManualLinkedInImport(payload) {
  const response = await http.post('/admin/linkedin/preview-manual', payload)
  return unwrap(response)
}

export async function importManualLinkedInData(payload) {
  const response = await http.post('/admin/linkedin/import-manual', {
    ...payload,
    approved: true,
    reviewedAt: new Date().toISOString(),
  })
  return unwrap(response)
}
