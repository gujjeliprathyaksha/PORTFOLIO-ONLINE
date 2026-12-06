export function formatDateRangePreset(days, now = new Date()) {
  const to = new Date(now)
  const from = new Date(now)
  from.setDate(from.getDate() - (days - 1))
  return {
    from: toIsoDate(from),
    to: toIsoDate(to),
  }
}

export function toIsoDate(date) {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

export function changedComparisonFields(comparison = {}) {
  if (Array.isArray(comparison.changedFields)) return comparison.changedFields
  if (Array.isArray(comparison.changes)) return comparison.changes.map((change) => change.field || change.key).filter(Boolean)
  return []
}
