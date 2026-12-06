import { http, unwrap } from './http.js'

export async function getTranslations(lang) {
  const response = await http.get(`/translations/${encodeURIComponent(lang)}`)
  return unwrap(response)
}

export async function getAdminTranslations(lang) {
  const response = await http.get(`/admin/translations/${encodeURIComponent(lang)}`)
  return unwrap(response)
}

export async function updateAdminTranslations(lang, entries) {
  const response = await http.put(`/admin/translations/${encodeURIComponent(lang)}`, { entries })
  return unwrap(response)
}
