import { describe, expect, it } from 'vitest'
import {
  formatExperienceDates,
  groupCareerMilestones,
  validateCareerMilestone,
  validateExperienceDates,
} from '../utils/journey.js'

describe('F-5 career and experience', () => {
  it('groups career milestones into four lanes', () => {
    const result = groupCareerMilestones([
      { id: '1', type: 'course_completed' },
      { id: '2', type: 'currently_learning' },
      { id: '3', type: 'goal_completed' },
      { id: '4', type: 'upcoming_goal' },
      { id: '5', type: 'course_completed' },
    ])
    expect(result.course_completed).toHaveLength(2)
    expect(result.currently_learning).toHaveLength(1)
    expect(result.goal_completed).toHaveLength(1)
    expect(result.upcoming_goal).toHaveLength(1)
  })

  it('renders current positions with Present', () => {
    expect(formatExperienceDates('2024-04-01', null, true)).toBe('2024-04-01 - Present')
    expect(formatExperienceDates('2023-06-01', '2023-09-30', false)).toBe('2023-06-01 - 2023-09-30')
  })

  it('validates experience dates and conditional career fields', () => {
    expect(validateExperienceDates('2025-01-01', '2024-01-01', false)).toContain('before')
    expect(validateExperienceDates('2025-01-01', null, true)).toBe('')
    expect(validateCareerMilestone({ type: 'currently_learning', title: { en: 'Learning' }, progress: 101 })).toContain('0 and 100')
    expect(validateCareerMilestone({ type: 'upcoming_goal', title: { en: 'Goal' } })).toContain('Target date')
  })
})
