const dtoFields = {
  profile: [
    'fullName', 'headline', 'introduction', 'careerObjective', 'summary',
    'location', 'languagesKnown', 'email', 'phone', 'photo', 'socialLinks',
  ],
  skill: ['name', 'category', 'level', 'levelLabel', 'status', 'icon'],
  project: [
    'title', 'shortDescription', 'description', 'features', 'caseStudy',
    'architecture', 'slug', 'category', 'techStack', 'challenges', 'screenshots',
    'architectureImage', 'githubUrl', 'liveUrl', 'status', 'isFeatured',
    'startDate', 'endDate',
  ],
  education: [
    'level', 'institution', 'boardOrUniversity', 'course', 'department',
    'startYear', 'endYear', 'grade', 'gradeType', 'achievements', 'description',
  ],
  certificate: [
    'title', 'issuer', 'issueDate', 'credentialId', 'verificationUrl',
    'image', 'file', 'category',
  ],
  achievement: ['title', 'description', 'type', 'date', 'organization', 'image'],
  career: ['type', 'title', 'description', 'progress', 'date', 'targetDate'],
  experience: [
    'type', 'organization', 'role', 'location', 'startDate', 'endDate',
    'isCurrent', 'responsibilities', 'technologies',
  ],
}

function pickFields(source, fields) {
  return Object.fromEntries(fields
    .filter((field) => Object.prototype.hasOwnProperty.call(source, field))
    .map((field) => [field, source[field]]))
}

export function toPortfolioDto(resource, values) {
  const fields = dtoFields[resource]
  if (!fields) throw new RangeError(`Unsupported portfolio resource: ${resource}`)
  if (!values || typeof values !== 'object' || Array.isArray(values)) {
    throw new TypeError('Portfolio DTO values must be an object')
  }

  const dto = pickFields(values, fields)
  if (resource === 'profile' && Array.isArray(dto.socialLinks)) {
    dto.socialLinks = dto.socialLinks.map((link) => pickFields(link, ['platform', 'url', 'label']))
  }
  if (resource === 'project' && Array.isArray(dto.challenges)) {
    dto.challenges = dto.challenges.map((challenge) => pickFields(challenge, ['challenge', 'solution']))
  }
  return dto
}
