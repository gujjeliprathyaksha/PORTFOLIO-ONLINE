export function trimChatHistory(history = [], limit = 8) {
  if (!Array.isArray(history)) return []
  return history.slice(-Math.max(0, limit))
}

export function mapAiError(normalized) {
  if (normalized.code === 'RATE_LIMITED') return 'Please wait a few minutes'
  if (normalized.code === 'AI_UNAVAILABLE') return 'The assistant is unavailable right now'
  if (normalized.code === 'AI_BAD_RESPONSE') return 'The assistant could not produce a valid response. Please retry.'
  if (!normalized.status) return 'The server is waking up, please retry in a moment'
  return normalized.message
}

export function shouldShowAiWidget(settings) {
  return settings?.features?.aiAssistant !== false
}
