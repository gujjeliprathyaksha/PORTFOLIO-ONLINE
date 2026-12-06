import { http, unwrap } from './http.js'

export async function getActivityLogs(params = {}) {
  const response = await http.get('/admin/activity-logs', { params })
  return unwrap(response)
}
