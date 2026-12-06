const sectionRoutes = {
  portfolio: '/portfolio',
  about: '/portfolio#about',
  skills: '/portfolio#skills',
  projects: '/projects',
  education: '/portfolio#education',
  certificates: '/portfolio#certificates',
  achievements: '/portfolio#achievements',
  journey: '/portfolio#journey',
  experience: '/portfolio#experience',
  blog: '/blog',
  contact: '/portfolio#contact',
  resume: '/resume',
  terminal: '/terminal',
  career: '/career-guidance',
}

export function mapVoicePhrase(text, keywords = {}) {
  const normalized = String(text || '').toLowerCase().trim()
  if (!normalized) return null
  for (const [section, phrases] of Object.entries(keywords)) {
    if ((phrases || []).some((phrase) => normalized.includes(String(phrase).toLowerCase()))) {
      return sectionRoutes[section] || null
    }
  }
  return null
}
