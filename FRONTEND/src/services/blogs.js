import { http, unwrap } from './http.js'

export async function getBlogs(params = {}) {
  const response = await http.get('/blogs', { params })
  return unwrap(response)
}

export async function getBlog(slug) {
  const response = await http.get(`/blogs/${encodeURIComponent(slug)}`)
  return unwrap(response)
}

export async function getAdminBlogs(params = {}) {
  const response = await http.get('/admin/blogs', { params })
  return unwrap(response)
}

export async function getAdminBlog(id) {
  const response = await http.get(`/admin/blogs/${encodeURIComponent(id)}`)
  return unwrap(response)
}

export async function createBlog(payload) {
  const response = await http.post('/admin/blogs', payload)
  return unwrap(response)
}

export async function updateBlog(id, payload) {
  const response = await http.put(`/admin/blogs/${encodeURIComponent(id)}`, payload)
  return unwrap(response)
}

export async function deleteBlog(id) {
  const response = await http.delete(`/admin/blogs/${encodeURIComponent(id)}`)
  return unwrap(response)
}

export async function setBlogStatus(id, status) {
  const response = await http.patch(`/admin/blogs/${encodeURIComponent(id)}/status`, { status })
  return unwrap(response)
}

export function buildBlogQuery(params = {}) {
  const search = new URLSearchParams()
  Object.entries(params).forEach(([key, value]) => {
    if (value !== '' && value !== null && value !== undefined) search.set(key, String(value))
  })
  return search.toString()
}
