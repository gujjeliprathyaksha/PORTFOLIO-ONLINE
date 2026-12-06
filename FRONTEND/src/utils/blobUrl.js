export function createPdfBlobUrl(blob) {
  if (!blob) return ''
  return URL.createObjectURL(blob)
}

export function revokeBlobUrl(url) {
  if (url) URL.revokeObjectURL(url)
}

export function isResumeNotFound(normalized) {
  return normalized?.status === 404 || normalized?.code === 'NOT_FOUND'
}
