export const careerTypes = [
  'course_completed',
  'currently_learning',
  'goal_completed',
  'upcoming_goal',
]

export function groupCareerMilestones(items = []) {
  return careerTypes.reduce((groups, type) => {
    groups[type] = items.filter((item) => item.type === type)
    return groups
  }, {})
}

export function formatExperienceDates(startDate, endDate, isCurrent) {
  if (!startDate) return ''
  return `${startDate} - ${isCurrent ? 'Present' : endDate || 'Present'}`
}

export function validateExperienceDates(startDate, endDate, isCurrent) {
  if (!startDate) return 'Start date is required'
  if (!isCurrent && endDate && new Date(endDate) < new Date(startDate)) {
    return 'End date cannot be before start date'
  }
  return ''
}


export function dateInputValue(value) {
  if (!value) return ''
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return ''
  return date.toISOString().slice(0, 10)
}

