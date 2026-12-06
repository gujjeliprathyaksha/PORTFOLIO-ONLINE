import { http, unwrap } from './http.js'

export async function trackEvent(type, target = '', section = '') {
  if (typeof navigator !== 'undefined' && navigator.doNotTrack === '1') return null
  if (typeof window !== 'undefined' && window.location.pathname.startsWith('/admin')) return null
  try {
    const response = await http.post('/analytics/track', { type, target, section })
    return unwrap(response)
  } catch {
    return null
  }
}

export async function getAnalyticsSummary(from, to) {
  const response = await http.get('/admin/analytics/summary', { params: { from, to } })
  return unwrap(response)
}

export async function getAnalyticsTimeseries(from, to, type, interval = 'day') {
  const response = await http.get('/admin/analytics/timeseries', {
    params: { from, to, type, interval },
  })
  return unwrap(response)
}
