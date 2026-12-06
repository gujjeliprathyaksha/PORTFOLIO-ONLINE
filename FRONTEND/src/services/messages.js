import { http, unwrap } from './http.js'

export async function getMessages(params = {}) {
  const response = await http.get('/admin/messages', { params })
  return unwrap(response)
}

export async function getMessage(id) {
  const response = await http.get(`/admin/messages/${encodeURIComponent(id)}`)
  return unwrap(response)
}

export async function setMessageStatus(id, status) {
  const response = await http.patch(`/admin/messages/${encodeURIComponent(id)}/status`, { status })
  return unwrap(response)
}

export async function replyToMessage(id, message) {
  const response = await http.post(`/admin/messages/${encodeURIComponent(id)}/reply`, { message })
  return unwrap(response)
}

export async function deleteMessage(id) {
  const response = await http.delete(`/admin/messages/${encodeURIComponent(id)}`)
  return unwrap(response)
}
