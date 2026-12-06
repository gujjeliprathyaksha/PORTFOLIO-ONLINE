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

export function validateCareerMilestone(form) {
  if (!form.title?.en?.trim()) return 'Title is required'
  if (form.type === 'currently_learning' && (
    form.progress === undefined ||
    Number(form.progress) < 0 ||
    Number(form.progress) > 100
  )) return 'Progress must be between 0 and 100'
  if (form.type === 'upcoming_goal' && !form.targetDate) return 'Target date is required'
  return ''
}
