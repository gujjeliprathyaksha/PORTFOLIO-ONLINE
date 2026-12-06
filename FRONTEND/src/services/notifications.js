import { http, unwrap } from './http.js'

export async function getNotifications(params = {}) {
  const response = await http.get('/admin/notifications', { params })
  return unwrap(response)
}

export async function getUnreadNotificationCount() {
  const response = await http.get('/admin/notifications/unread-count')
  return unwrap(response)
}

export async function markNotificationRead(id) {
  const response = await http.patch(`/admin/notifications/${encodeURIComponent(id)}/read`)
  return unwrap(response)
}

export async function markAllNotificationsRead() {
  const response = await http.patch('/admin/notifications/read-all')
  return unwrap(response)
}
