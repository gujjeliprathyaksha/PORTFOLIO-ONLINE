const languages = ['en', 'te', 'hi']

function text(value) {
  return typeof value === 'string' ? value : ''
}

function localized(value) {
  if (typeof value === 'string') return value
  if (!value || typeof value !== 'object' || Array.isArray(value)) return undefined
  const result = Object.fromEntries(
    languages
      .filter((language) => typeof value[language] === 'string')
      .map((language) => [language, value[language]]),
  )
  return Object.keys(result).length ? result : undefined
}

function textList(value, isLocalized = false) {
  if (!Array.isArray(value)) return []
  return value
    .map((item) => isLocalized ? localized(item) : text(item))
    .filter((item) => item !== '' && item !== undefined)
}

function safeUrl(value, allowMail = false) {
  if (typeof value !== 'string' || !value.trim()) return ''
  if (value.startsWith('/') && !value.startsWith('//')) return value
  try {
    const url = new URL(value)
    if (url.protocol === 'https:' || url.protocol === 'http:' || (allowMail && url.protocol === 'mailto:')) {
      return url.href
    }
  } catch {
    return ''
  }
  return ''
}

function asset(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null
  const url = safeUrl(value.url)
  if (!url) return null
  return {
    url,
    publicId: text(value.publicId),
    resourceType: text(value.resourceType),
    format: text(value.format),
    bytes: Number.isFinite(value.bytes) ? value.bytes : undefined,
  }
}

function visible(record, kind) {
  if (!record || typeof record !== 'object' || Array.isArray(record) || record.isVisible === false) return false
  if (kind === 'project' && (typeof record.status !== 'string' || record.status.toLowerCase() !== 'published')) return false
  return true
}

function publicProfile(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null
  const email = text(value.email).trim()
  const phone = text(value.phone).trim()
  return {
    fullName: text(value.fullName),
    headline: localized(value.headline),
    introduction: localized(value.introduction),
    careerObjective: localized(value.careerObjective),
    summary: localized(value.summary),
    location: text(value.location),
    languagesKnown: textList(value.languagesKnown),
    email: /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ? email : '',
    phone: /^[+()\d.\s-]+$/.test(phone) && phone.replace(/\D/g, '').length >= 5 ? phone : '',
    photo: asset(value.photo),
    socialLinks: Array.isArray(value.socialLinks)
      ? value.socialLinks.map((link) => {
        if (!link || typeof link !== 'object') return null
        const url = safeUrl(link.url, true)
        if (!url) return null
        return { platform: text(link.platform), url, label: text(link.label) }
      }).filter(Boolean)
      : [],
  }
}

function publicSkill(item) {
  return {
    id: text(item.id),
    name: text(item.name),
    category: text(item.category),
    level: Number.isFinite(item.level) ? item.level : undefined,
    levelLabel: text(item.levelLabel),
    status: text(item.status),
    icon: text(item.icon),
  }
}

function publicProject(item) {
  return {
    id: text(item.id),
    title: localized(item.title),
    shortDescription: localized(item.shortDescription),
    description: localized(item.description),
    features: textList(item.features, true),
    caseStudy: localized(item.caseStudy),
    architecture: localized(item.architecture),
    slug: text(item.slug),
    category: text(item.category),
    techStack: textList(item.techStack),
    challenges: Array.isArray(item.challenges)
      ? item.challenges
        .filter((challenge) => challenge && typeof challenge === 'object')
        .map((challenge) => ({ challenge: localized(challenge.challenge), solution: localized(challenge.solution) }))
      : [],
    screenshots: Array.isArray(item.screenshots) ? item.screenshots.map(asset).filter(Boolean) : [],
    architectureImage: asset(item.architectureImage),
    githubUrl: safeUrl(item.githubUrl),
    liveUrl: safeUrl(item.liveUrl),
    status: text(item.status),
    isFeatured: item.isFeatured === true,
    startDate: text(item.startDate),
    endDate: text(item.endDate),
  }
}

const recordSanitizers = {
  skill: publicSkill,
  project: publicProject,
  education: (item) => ({
    id: text(item.id),
    level: text(item.level),
    institution: text(item.institution),
    boardOrUniversity: text(item.boardOrUniversity),
    course: localized(item.course),
    department: text(item.department),
    startYear: item.startYear,
    endYear: item.endYear,
    grade: text(item.grade),
    gradeType: text(item.gradeType),
    achievements: localized(item.achievements),
    description: localized(item.description),
  }),
  certificate: (item) => ({
    id: text(item.id),
    title: localized(item.title),
    issuer: text(item.issuer),
    issueDate: text(item.issueDate),
    credentialId: text(item.credentialId),
    verificationUrl: safeUrl(item.verificationUrl),
    image: asset(item.image),
    file: asset(item.file),
    category: text(item.category),
  }),
  achievement: (item) => ({
    id: text(item.id),
    title: localized(item.title),
    description: localized(item.description),
    type: text(item.type),
    date: text(item.date),
    organization: text(item.organization),
    image: asset(item.image),
  }),
  career: (item) => ({
    id: text(item.id),
    type: text(item.type),
    title: localized(item.title),
    description: localized(item.description),
    progress: Number.isFinite(item.progress) ? item.progress : undefined,
    date: text(item.date),
    targetDate: text(item.targetDate),
  }),
  experience: (item) => ({
    id: text(item.id),
    type: text(item.type),
    organization: text(item.organization),
    role: localized(item.role),
    location: text(item.location),
    startDate: text(item.startDate),
    endDate: text(item.endDate),
    isCurrent: item.isCurrent === true,
    responsibilities: textList(item.responsibilities, true),
    technologies: textList(item.technologies),
  }),
}

export function sanitizePublicProfile(value) {
  return publicProfile(value)
}

export function sanitizePublicRecord(kind, value) {
  const sanitize = recordSanitizers[kind]
  return sanitize && visible(value, kind) ? sanitize(value) : null
}

export function sanitizePublicRecords(kind, values) {
  if (!Array.isArray(values)) return []
  return values.map((value) => sanitizePublicRecord(kind, value)).filter(Boolean)
}

export function sanitizePublicAsset(value) {
  return asset(value)
}
