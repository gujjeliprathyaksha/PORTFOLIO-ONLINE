import { http, unwrap } from './http.js'

export async function sendContact(payload) {
  const response = await http.post('/contact', payload)
  return { ...unwrap(response), status: response.status }
}
