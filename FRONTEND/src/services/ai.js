import { http, unwrap } from './http.js'

export async function chatWithAssistant(payload) {
  const response = await http.post('/ai/chat', payload)
  return unwrap(response)
}

export async function explainProject(payload) {
  const response = await http.post('/ai/explain-project', payload)
  return unwrap(response)
}

export async function getCareerGuidance(payload) {
  const response = await http.post('/ai/career-guidance', payload)
  return unwrap(response)
}

export async function generateDraft(payload) {
  const response = await http.post('/admin/ai/draft', payload)
  return unwrap(response)
}

export async function generateAiOperation(operation, input) {
  const response = await http.post('/admin/ai/operation', { operation, input })
  return unwrap(response)
}

export async function getKnowledge(params = {}) {
  const response = await http.get('/admin/ai/knowledge', { params })
  return unwrap(response)
}

export async function createKnowledge(payload) {
  const response = await http.post('/admin/ai/knowledge', payload)
  return unwrap(response)
}

export async function updateKnowledge(id, payload) {
  const response = await http.put(`/admin/ai/knowledge/${encodeURIComponent(id)}`, payload)
  return unwrap(response)
}

export async function deleteKnowledge(id) {
  const response = await http.delete(`/admin/ai/knowledge/${encodeURIComponent(id)}`)
  return unwrap(response)
}

export async function setKnowledgeVisibility(id, isVisible) {
  const response = await http.patch(`/admin/ai/knowledge/${encodeURIComponent(id)}/visibility`, { isVisible })
  return unwrap(response)
}
