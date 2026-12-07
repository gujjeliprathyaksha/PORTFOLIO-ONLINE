import { describe, expect, it } from 'vitest'
import { getAdminProjects, reorderProjects } from '../services/projects.js'

describe('project ordering API integration', () => {
  it('persists item order through the documented reorder endpoint', async () => {
    const initial = await getAdminProjects()
    const reversedItems = [...initial.data].reverse()

    await reorderProjects(reversedItems.map((project, index) => ({
      id: project.id,
      order: index + 1,
    })))

    const updated = await getAdminProjects()
    expect(updated.data.map((project) => project.id)).toEqual(reversedItems.map((project) => project.id))
  })
})
