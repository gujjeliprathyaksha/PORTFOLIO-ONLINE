import { http, unwrap } from './http.js'

export async function getSystemHealth() {
  const response = await http.get('/health')
  return unwrap(response)
}
