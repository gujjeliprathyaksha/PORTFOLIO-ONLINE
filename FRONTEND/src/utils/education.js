export function formatEducationGrade(grade, gradeType) {
  if (grade === null || grade === undefined || grade === '') return ''
  const type = (gradeType || '').toLowerCase()
  if (type === 'cgpa') return `CGPA ${grade}`
  if (type === 'percentage') return `${grade}%`
  return String(grade)
}

export function formatEndYear(endYear) {
  return endYear || 'Present'
}

export function validateEducationYears(startYear, endYear) {
  if (!startYear) return 'Start year is required'
  if (endYear && Number(endYear) < Number(startYear)) return 'End year cannot be before start year'
  return ''
}

export function isHttpUrl(value) {
  if (!value) return true
  try {
    const url = new URL(value)
    return url.protocol === 'http:' || url.protocol === 'https:'
  } catch {
    return false
  }
}
