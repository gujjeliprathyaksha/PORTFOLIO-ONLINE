import { http, unwrap } from './http.js'

export async function uploadAsset(file, folder, onUploadProgress) {
  const formData = new FormData()
  formData.append('file', file)
  formData.append('folder', folder)
  const response = await http.post('/admin/uploads', formData, { onUploadProgress })
  return unwrap(response)
}

export async function deleteAsset(publicId, resourceType) {
  const response = await http.delete('/admin/uploads', { data: { publicId, resourceType } })
  return unwrap(response)
}
