import { http, unwrap } from './http.js'

export async function searchDiscovery(params = {}) {
  const response = await http.get('/discovery/search', { params })
  return unwrap(response)
}

export async function submitDiscoveryReport(payload) {
  const response = await http.post('/discovery/reports', payload)
  return unwrap(response)
}

export async function getDiscoveryReports(params = {}) {
  const response = await http.get('/admin/discovery-reports', { params })
  return unwrap(response)
}

export async function moderateDiscoveryReport(id, status) {
  const response = await http.patch(
    `/admin/discovery-reports/${encodeURIComponent(id)}`,
    { status },
  )
  return unwrap(response)
}
