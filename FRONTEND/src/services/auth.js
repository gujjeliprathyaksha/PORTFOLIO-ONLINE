import axios from 'axios'
import { http, unwrap } from './http.js'

export async function login(credentials) {
  const response = await http.post('/auth/login', credentials)
  return unwrap(response)
}

export async function refreshSession() {
  const response = await http.post('/auth/refresh')
  return unwrap(response)
}

export async function getCurrentAdmin() {
  const response = await http.get('/auth/me')
  return unwrap(response)
}

export async function logout() {
  const response = await http.post('/auth/logout')
  return unwrap(response)
}

export async function changePassword(payload) {
  const response = await http.patch('/auth/change-password', payload)
  return unwrap(response)
}

export async function forgotPassword(email) {
  const response = await http.post('/auth/forgot-password', { email })
  return unwrap(response)
}

export async function resetPassword(payload) {
  const response = await http.post('/auth/reset-password', payload)
  return unwrap(response)
}

export function isAxiosError(error) {
  return axios.isAxiosError(error)
}
