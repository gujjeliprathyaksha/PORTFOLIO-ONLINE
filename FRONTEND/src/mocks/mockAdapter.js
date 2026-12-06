import axios from 'axios'

const mockState = {
  settings: {
    languages: { enabled: ['en', 'te', 'hi'], default: 'en' },
    theme: { defaultMode: 'dark', accentColor: '129 140 248' },
    features: { blog: true, terminal: true, voice: true, github: true, aiAssistant: true },
    siteTitle: 'Sample Developer',
    githubUsername: 'sample-developer',
    contactNotificationEmail: 'sample@example.com',
    resumeOptions: { allowGenerate: true, templates: ['modern', 'classic', 'minimal'], defaultTemplate: 'modern', showEmail: true, showPhone: true },
  },
  translations: {
    en: { 'nav.about': 'About' },
    te: {},
    hi: {},
  },
  admins: [
    { id: 'sample-admin', name: 'Sample Developer', email: 'sample@example.com', role: 'superadmin', isActive: true, mustChangePassword: false },
  ],
  profile: {
    fullName: 'Sample Developer',
    headline: 'Product-minded full-stack engineer',
    introduction: 'Sample portfolio copy for frontend development.',
    summary: { en: 'I design and build accessible, resilient digital products.', te: 'ఆధునిక డిజిటల్ ఉత్పత్తులను నేను రూపొందిస్తాను.', hi: 'मैं आधुनिक डिजिटल उत्पाद बनाता हूं।' },
    location: 'Sample City',
    languagesKnown: ['English', 'Telugu', 'Hindi'],
    email: 'sample@example.com',
    phone: '+91 00000 00000',
    photo: { url: 'https://placehold.co/600x600/111827/818cf8?text=Sample', publicId: 'sample-photo', resourceType: 'image', format: 'png', bytes: 12000 },
    socialLinks: [
      { platform: 'github', url: 'https://github.com', label: 'GitHub' },
      { platform: 'linkedin', url: 'https://linkedin.com', label: 'LinkedIn' },
    ],
  },
  skills: [
    { id: 'skill-react', name: 'React', category: 'frontend', level: 90, levelLabel: 'Advanced', status: 'mastered', icon: 'code', isVisible: true, order: 1 },
    { id: 'skill-node', name: 'Node.js', category: 'backend', level: 82, levelLabel: 'Advanced', status: 'using', icon: 'server', isVisible: true, order: 2 },
    { id: 'skill-mongo', name: 'MongoDB', category: 'database', level: 78, levelLabel: 'Proficient', status: 'using', icon: 'database', isVisible: true, order: 3 },
    { id: 'skill-js', name: 'JavaScript', category: 'programming', level: 88, levelLabel: 'Advanced', status: 'mastered', icon: 'braces', isVisible: true, order: 4 },
  ],
  education: [
    { id: 'edu-1', level: 'graduation', institution: 'Sample University', boardOrUniversity: 'Sample Board', course: { en: 'Bachelor of Technology', te: 'బ్యాచిలర్ ఆఫ్ టెక్నాలజీ', hi: 'बैचलर ऑफ टेक्नोलॉजी' }, department: 'Computer Science', startYear: 2021, endYear: null, grade: '8.9', gradeType: 'CGPA', achievements: 'Sample academic achievement', description: { en: 'Sample degree description' }, isVisible: true, order: 1 },
  ],
  certificates: [
    { id: 'cert-1', title: { en: 'Sample React Certificate', te: 'నమూనా React సర్టిఫికేట్', hi: 'सैंपल रिएक्ट प्रमाणपत्र' }, issuer: 'Sample Academy', issueDate: '2025-06-15', credentialId: 'SAMPLE-REACT-001', verificationUrl: 'https://example.com/verify/SAMPLE-REACT-001', image: { url: 'https://placehold.co/800x560/111827/818cf8?text=Sample+Certificate', publicId: 'sample-certificate', resourceType: 'image', format: 'png', bytes: 12000 }, file: { url: 'https://example.com/sample-certificate.pdf', publicId: 'sample-certificate-file', resourceType: 'raw', format: 'pdf', bytes: 12000 }, category: 'Development', isVisible: true, order: 1 },
  ],
  achievements: [
    { id: 'ach-1', title: { en: 'Sample Hackathon Winner', te: 'నమూనా హ్యాకథాన్ విజేత', hi: 'सैंपल हैकाथॉन विजेता' }, description: { en: 'A clearly labeled sample achievement.' }, type: 'hackathon', date: '2025-11-10', organization: 'Sample Technology Club', image: null, isVisible: true, order: 1 },
  ],
  career: [
    { id: 'career-1', type: 'course_completed', title: { en: 'Sample React Course', te: 'నమూనా React కోర్స్', hi: 'सैंपल रिएक्ट पाठ्यक्रम' }, description: { en: 'Completed a sample React course.' }, date: '2025-08-20', isVisible: true, order: 1 },
    { id: 'career-2', type: 'currently_learning', title: { en: 'Learning AI Integration', te: 'AI ఇంటిగ్రేషన్ నేర్చుకుంటున్నాను', hi: 'एआई इंटीग्रेशन सीख रहा हूं' }, description: { en: 'A sample in-progress learning goal.' }, progress: 68, date: '2026-02-01', isVisible: true, order: 2 },
    { id: 'career-3', type: 'goal_completed', title: { en: 'Publish a MERN Portfolio', te: 'MERN పోర్ట్ఫోలియోను ప్రచురించండి', hi: 'एक एमईआरएन पोर्टफोलियो प्रकाशित करें' }, description: { en: 'A sample completed goal.' }, date: '2026-03-15', isVisible: true, order: 3 },
    { id: 'career-4', type: 'upcoming_goal', title: { en: 'Contribute to Open Source', te: 'ఓపెన్ సోర్స్‌కు సహకరించండి', hi: 'ओपन सोर्स में योगदान दें' }, description: { en: 'A sample upcoming goal.' }, targetDate: '2026-12-31', isVisible: true, order: 4 },
  ],
  experience: [
    { id: 'exp-1', type: 'work', organization: 'Sample Labs', role: { en: 'Frontend Developer', te: 'ఫ్రంట్‌ఎండ్ డెవలపర్', hi: 'फ्रंटेंड डेवलपर' }, location: 'Sample City', startDate: '2024-04-01', endDate: null, isCurrent: true, responsibilities: ['Build accessible React interfaces', 'Collaborate with sample backend engineers'], technologies: ['React', 'JavaScript', 'Tailwind'], isVisible: true, order: 1 },
    { id: 'exp-2', type: 'internship', organization: 'Sample Academy', role: { en: 'Software Engineering Intern', te: 'సాఫ్ట్‌వేర్ ఇంజినీరింగ్ ఇంటర్న్', hi: 'सॉफ्टवेयर इंजीनियरिंग इंटर्न' }, location: 'Remote', startDate: '2023-06-01', endDate: '2023-09-30', isCurrent: false, responsibilities: ['Created sample UI components'], technologies: ['JavaScript', 'Node.js'], isVisible: true, order: 2 },
  ],
  messages: [
    { id: 'msg-1', type: 'recruiter', name: 'Sample Recruiter', email: 'recruiter@example.com', subject: 'Sample role enquiry', message: 'This is a clearly labeled sample recruiter message.', company: 'Sample Company', status: 'new', replies: [], createdAt: '2026-12-01T09:00:00Z' },
    { id: 'msg-2', type: 'collaboration', name: 'Sample Collaborator', email: 'collab@example.com', subject: 'Sample collaboration', message: 'I would like to discuss a sample collaboration.', company: '', status: 'read', replies: [], createdAt: '2026-12-02T10:00:00Z' },
  ],
  notifications: [
    { id: 'notify-1', type: 'message', title: 'New sample message', body: 'A sample recruiter enquiry arrived.', link: '/admin/messages', isRead: false, createdAt: '2026-12-06T09:00:00Z' },
    { id: 'notify-2', type: 'system', title: 'Portfolio updated', body: 'Sample profile content is ready.', link: '/admin/profile', isRead: true, createdAt: '2026-12-05T12:00:00Z' },
  ],
  aiKnowledge: [
    { id: 'knowledge-1', title: 'Sample portfolio fact', content: 'The portfolio owner is a Sample Developer who builds React applications.', isVisible: true },
  ],
  projects: [
    { id: '1', title: 'Sample AI Dashboard', slug: 'sample-ai-dashboard', shortDescription: 'A sample analytics and AI operations dashboard.', description: 'A polished sample project illustrating a contract-ready React interface.', features: ['Live analytics', 'Accessible UI'], techStack: ['React', 'Node.js'], isFeatured: true, status: 'published', isVisible: true, startDate: '2025-01-01' },
    { id: '2', title: 'Sample Commerce Platform', slug: 'sample-commerce-platform', shortDescription: 'A sample multi-tenant commerce experience.', description: 'A sample project for demonstrating filtering and detail routes.', features: ['Catalog', 'Checkout'], techStack: ['React', 'MongoDB'], isFeatured: false, status: 'published', isVisible: true, startDate: '2024-05-01' },
  ],
  blogs: [
    { id: '1', title: 'Welcome to the Sample Blog', slug: 'welcome-to-the-sample-blog', excerpt: 'Sample article about building a premium portfolio.', content: { en: '# Sample article\n\nThis is clearly sample content.' }, category: 'Engineering', tags: ['React'], status: 'published', isVisible: true, readingTime: 3 },
  ],
  resumes: [
    { id: 'resume-1', title: 'Sample Developer Resume', versionLabel: 'v1', isActive: true, url: 'https://example.com/sample-resume.pdf', file: { url: 'https://example.com/sample-resume.pdf', publicId: 'sample-resume', resourceType: 'raw', format: 'pdf', bytes: 12000 } },
  ],
  analyticsEvents: [
    { type: 'page_view', date: '2026-12-01', count: 12 },
    { type: 'page_view', date: '2026-12-02', count: 18 },
    { type: 'page_view', date: '2026-12-03', count: 21 },
    { type: 'page_view', date: '2026-12-04', count: 16 },
  ],
  contentVersions: [
    { id: 'version-1', model: 'Skill', docId: 'skill-react', versionNumber: 1, createdAt: '2026-12-01T10:00:00Z', snapshot: { name: 'React', level: 80 } },
    { id: 'version-2', model: 'Skill', docId: 'skill-react', versionNumber: 2, createdAt: '2026-12-03T14:00:00Z', snapshot: { name: 'React', level: 90 } },
  ],
  activityLogs: [
    { id: 'log-1', actorName: 'Sample Admin', action: 'skill.update', targetName: 'React', createdAt: '2026-12-03T14:00:00Z' },
    { id: 'log-2', actorName: 'Sample Admin', action: 'profile.update', targetName: 'Profile', createdAt: '2026-12-02T11:30:00Z' },
  ],
}

let expiredRequestCount = 0

const delay = () => new Promise((resolve) => setTimeout(resolve, 240))

function success(data, message = 'Success', meta) {
  return { success: true, message, data, ...(meta ? { meta } : {}) }
}

function error(message, code = 'NOT_FOUND') {
  return { success: false, message, code, errors: [] }
}

function reject(config, status, payload) {
  throw new axios.AxiosError(
    payload.message,
    payload.code,
    config,
    null,
    {
      data: payload,
      status,
      statusText: 'Error',
      headers: {},
      config,
    },
  )
}

export async function mockAdapter(config) {
  await delay()
  const method = (config.method || 'get').toLowerCase()
  const url = new URL(config.url, 'http://mock.local').pathname
  let status = 200
  let payload

  if (url === '/health') {
    payload = success({ status: 'ok', sample: true }, 'Mock API is healthy')
  } else if (url === '/profile') {
    payload = success(mockState.profile, 'Sample profile loaded')
  } else if (url === '/skills') {
    const visible = mockState.skills.filter((item) => item.isVisible)
    payload = success(visible, 'Sample skills loaded')
  } else if (url === '/education') {
    payload = success(mockState.education.filter((item) => item.isVisible), 'Sample education loaded')
  } else if (url === '/certificates') {
    payload = success(mockState.certificates.filter((item) => item.isVisible), 'Sample certificates loaded')
  } else if (url === '/achievements') {
    payload = success(mockState.achievements.filter((item) => item.isVisible), 'Sample achievements loaded')
  } else if (url === '/career') {
    const query = new URL(config.url, 'http://mock.local').searchParams
    const type = query.get('type')
    payload = success(mockState.career.filter((item) => item.isVisible && (!type || item.type === type)), 'Sample career milestones loaded')
  } else if (url === '/experience') {
    payload = success(mockState.experience.filter((item) => item.isVisible), 'Sample experience loaded')
  } else if (url === '/admin/profile' && method === 'get') {
    payload = success(mockState.profile, 'Sample profile loaded')
  } else if (url === '/admin/profile' && method === 'put') {
    mockState.profile = { ...mockState.profile, ...JSON.parse(config.data || '{}') }
    payload = success(mockState.profile, 'Sample profile updated')
  } else if (url === '/admin/skills' && method === 'get') {
    payload = success(mockState.skills, 'Sample admin skills loaded', { page: 1, limit: 10, total: mockState.skills.length, totalPages: 1 })
  } else if (url === '/admin/skills' && method === 'post') {
    const body = JSON.parse(config.data || '{}')
    const item = { id: `skill-${Date.now()}`, order: mockState.skills.length + 1, isVisible: true, ...body }
    mockState.skills.push(item)
    status = 201
    payload = success(item, 'Sample skill created')
  } else if (/^\/admin\/skills\/[^/]+$/.test(url) && method === 'put') {
    const id = url.split('/').pop()
    const index = mockState.skills.findIndex((item) => item.id === id)
    if (index < 0) {
      status = 404
      payload = error('Sample skill was not found')
    } else {
      mockState.skills[index] = { ...mockState.skills[index], ...JSON.parse(config.data || '{}') }
      payload = success(mockState.skills[index], 'Sample skill updated')
    }
  } else if (/^\/admin\/skills\/[^/]+$/.test(url) && method === 'delete') {
    const id = url.split('/').pop()
    const index = mockState.skills.findIndex((item) => item.id === id)
    if (index < 0) {
      status = 404
      payload = error('Sample skill was not found')
    } else {
      const [removed] = mockState.skills.splice(index, 1)
      payload = success(removed, 'Sample skill deleted')
    }
  } else if (/^\/admin\/skills\/[^/]+\/visibility$/.test(url) && method === 'patch') {
    const id = url.split('/')[3]
    const skill = mockState.skills.find((item) => item.id === id)
    if (!skill) {
      status = 404
      payload = error('Sample skill was not found')
    } else {
      skill.isVisible = JSON.parse(config.data || '{}').isVisible
      payload = success(skill, 'Sample skill visibility updated')
    }
  } else if (url === '/admin/skills/reorder' && method === 'patch') {
    const { items } = JSON.parse(config.data || '{}')
    items?.forEach((item) => {
      const skill = mockState.skills.find((entry) => entry.id === item.id)
      if (skill) skill.order = item.order
    })
    mockState.skills.sort((a, b) => a.order - b.order)
    payload = success(mockState.skills, 'Sample skills reordered')
  } else if (url === '/projects') {
    const query = new URL(config.url, 'http://mock.local').searchParams
    const page = Number(query.get('page') || 1)
    const limit = Number(query.get('limit') || 10)
    let items = mockState.projects.filter((item) => item.isVisible)
    const search = query.get('search')
    const category = query.get('category')
    const technology = query.get('tag')
    const featured = query.get('featured')
    if (search) items = items.filter((item) => `${item.title} ${item.shortDescription}`.toLowerCase().includes(search.toLowerCase()))
    if (category) items = items.filter((item) => item.category === category)
    if (technology) items = items.filter((item) => (item.techStack || []).includes(technology))
    if (featured === 'true') items = items.filter((item) => item.isFeatured)
    const totalPages = Math.max(1, Math.ceil(items.length / limit))
    payload = success(items.slice((page - 1) * limit, page * limit), 'Sample projects loaded', {
      page,
      limit,
      total: items.length,
      totalPages,
    })
  } else if (url.startsWith('/projects/')) {
    const slug = decodeURIComponent(url.split('/').pop())
    const project = mockState.projects.find((item) => item.slug === slug)
    payload = project
      ? success(project, 'Sample project loaded')
      : error('Sample project was not found')
  } else if (url === '/github/profile') {
    payload = success({ name: 'Sample Developer', avatarUrl: 'https://placehold.co/160x160/111827/818cf8?text=SD', followers: 42, publicRepos: 18 }, 'Sample GitHub profile loaded')
  } else if (url === '/github/repos') {
    payload = success([
      { id: 'repo-1', name: 'sample-ai-dashboard', description: 'Sample analytics and AI operations dashboard', language: 'JavaScript', stars: 18, forks: 4, updatedAt: '2026-01-15', url: 'https://github.com/sample-developer/sample-ai-dashboard' },
      { id: 'repo-2', name: 'sample-portfolio', description: 'Sample MERN personal portfolio', language: 'JavaScript', stars: 12, forks: 2, updatedAt: '2026-02-10', url: 'https://github.com/sample-developer/sample-portfolio' },
    ], 'Sample GitHub repositories loaded')
  } else if (url === '/admin/uploads' && method === 'post') {
    const file = typeof config.data?.get === 'function' ? config.data.get('file') : null
    const folder = typeof config.data?.get === 'function' ? config.data.get('folder') : 'portfolio'
    const asset = {
      url: 'https://placehold.co/800x500/111827/818cf8?text=Uploaded+Sample',
      publicId: `sample-${Date.now()}`,
      resourceType: file?.type === 'application/pdf' ? 'raw' : 'image',
      format: file?.type?.split('/')?.[1] || 'png',
      bytes: file?.size || 12000,
      folder,
    }
    payload = success(asset, 'Sample upload completed')
  } else if (url === '/admin/uploads' && method === 'delete') {
    payload = success(null, 'Sample upload removed')
  } else if (url === '/admin/projects' && method === 'get') {
    payload = success(mockState.projects, 'Sample admin projects loaded', { page: 1, limit: 10, total: mockState.projects.length, totalPages: 1 })
  } else if (url === '/admin/projects' && method === 'post') {
    const body = JSON.parse(config.data || '{}')
    const project = { id: `project-${Date.now()}`, slug: body.slug || `sample-project-${Date.now()}`, isVisible: true, status: 'draft', techStack: [], features: [], screenshots: [], challenges: [], ...body }
    mockState.projects.push(project)
    status = 201
    payload = success(project, 'Sample project created')
  } else if (/^\/admin\/projects\/[^/]+$/.test(url) && method === 'get') {
    const id = url.split('/').pop()
    const project = mockState.projects.find((item) => item.id === id || item.slug === id)
    payload = project ? success(project, 'Sample project loaded') : error('Sample project was not found')
  } else if (/^\/admin\/projects\/[^/]+$/.test(url) && method === 'put') {
    const id = url.split('/').pop()
    const index = mockState.projects.findIndex((item) => item.id === id || item.slug === id)
    if (index < 0) {
      status = 404
      payload = error('Sample project was not found')
    } else {
      mockState.projects[index] = { ...mockState.projects[index], ...JSON.parse(config.data || '{}') }
      payload = success(mockState.projects[index], 'Sample project updated')
    }
  } else if (/^\/admin\/projects\/[^/]+$/.test(url) && method === 'delete') {
    const id = url.split('/').pop()
    const index = mockState.projects.findIndex((item) => item.id === id || item.slug === id)
    if (index < 0) {
      status = 404
      payload = error('Sample project was not found')
    } else {
      const [removed] = mockState.projects.splice(index, 1)
      payload = success(removed, 'Sample project deleted')
    }
  } else if (/^\/admin\/projects\/[^/]+\/visibility$/.test(url) && method === 'patch') {
    const id = url.split('/')[3]
    const project = mockState.projects.find((item) => item.id === id)
    if (!project) {
      status = 404
      payload = error('Sample project was not found')
    } else {
      project.isVisible = JSON.parse(config.data || '{}').isVisible
      payload = success(project, 'Sample project visibility updated')
    }
  } else if (url === '/admin/education' && method === 'get') {
    payload = success(mockState.education, 'Sample education loaded')
  } else if (url === '/admin/education' && method === 'post') {
    const body = JSON.parse(config.data || '{}')
    const item = { id: `edu-${Date.now()}`, isVisible: true, order: mockState.education.length + 1, ...body }
    mockState.education.push(item)
    status = 201
    payload = success(item, 'Sample education created')
  } else if (/^\/admin\/education\/[^/]+$/.test(url) && method === 'put') {
    const id = url.split('/').pop()
    const index = mockState.education.findIndex((item) => item.id === id)
    if (index < 0) { status = 404; payload = error('Sample education was not found') }
    else { mockState.education[index] = { ...mockState.education[index], ...JSON.parse(config.data || '{}') }; payload = success(mockState.education[index], 'Sample education updated') }
  } else if (/^\/admin\/education\/[^/]+$/.test(url) && method === 'delete') {
    const id = url.split('/').pop()
    const index = mockState.education.findIndex((item) => item.id === id)
    if (index < 0) { status = 404; payload = error('Sample education was not found') }
    else { const [removed] = mockState.education.splice(index, 1); payload = success(removed, 'Sample education deleted') }
  } else if (/^\/admin\/education\/[^/]+\/visibility$/.test(url) && method === 'patch') {
    const id = url.split('/')[3]
    const item = mockState.education.find((entry) => entry.id === id)
    if (!item) { status = 404; payload = error('Sample education was not found') }
    else { item.isVisible = JSON.parse(config.data || '{}').isVisible; payload = success(item, 'Sample education visibility updated') }
  } else if (url === '/admin/education/reorder' && method === 'patch') {
    const { items } = JSON.parse(config.data || '{}')
    items?.forEach((entry) => { const item = mockState.education.find((row) => row.id === entry.id); if (item) item.order = entry.order })
    mockState.education.sort((a, b) => (a.order || 0) - (b.order || 0))
    payload = success(mockState.education, 'Sample education reordered')
  } else if (url === '/admin/certificates' && method === 'get') {
    payload = success(mockState.certificates, 'Sample certificates loaded')
  } else if (url === '/admin/certificates' && method === 'post') {
    const body = JSON.parse(config.data || '{}')
    const item = { id: `cert-${Date.now()}`, isVisible: true, order: mockState.certificates.length + 1, ...body }
    mockState.certificates.push(item); status = 201; payload = success(item, 'Sample certificate created')
  } else if (/^\/admin\/certificates\/[^/]+$/.test(url) && method === 'put') {
    const id = url.split('/').pop(); const index = mockState.certificates.findIndex((item) => item.id === id)
    if (index < 0) { status = 404; payload = error('Sample certificate was not found') } else { mockState.certificates[index] = { ...mockState.certificates[index], ...JSON.parse(config.data || '{}') }; payload = success(mockState.certificates[index], 'Sample certificate updated') }
  } else if (/^\/admin\/certificates\/[^/]+$/.test(url) && method === 'delete') {
    const id = url.split('/').pop(); const index = mockState.certificates.findIndex((item) => item.id === id)
    if (index < 0) { status = 404; payload = error('Sample certificate was not found') } else { const [removed] = mockState.certificates.splice(index, 1); payload = success(removed, 'Sample certificate deleted') }
  } else if (/^\/admin\/certificates\/[^/]+\/visibility$/.test(url) && method === 'patch') {
    const id = url.split('/')[3]; const item = mockState.certificates.find((entry) => entry.id === id)
    if (!item) { status = 404; payload = error('Sample certificate was not found') } else { item.isVisible = JSON.parse(config.data || '{}').isVisible; payload = success(item, 'Sample certificate visibility updated') }
  } else if (url === '/admin/certificates/reorder' && method === 'patch') {
    const { items } = JSON.parse(config.data || '{}'); items?.forEach((entry) => { const item = mockState.certificates.find((row) => row.id === entry.id); if (item) item.order = entry.order }); mockState.certificates.sort((a, b) => (a.order || 0) - (b.order || 0)); payload = success(mockState.certificates, 'Sample certificates reordered')
  } else if (url === '/admin/achievements' && method === 'get') {
    payload = success(mockState.achievements, 'Sample achievements loaded')
  } else if (url === '/admin/achievements' && method === 'post') {
    const body = JSON.parse(config.data || '{}'); const item = { id: `ach-${Date.now()}`, isVisible: true, order: mockState.achievements.length + 1, ...body }; mockState.achievements.push(item); status = 201; payload = success(item, 'Sample achievement created')
  } else if (/^\/admin\/achievements\/[^/]+$/.test(url) && method === 'put') {
    const id = url.split('/').pop(); const index = mockState.achievements.findIndex((item) => item.id === id)
    if (index < 0) { status = 404; payload = error('Sample achievement was not found') } else { mockState.achievements[index] = { ...mockState.achievements[index], ...JSON.parse(config.data || '{}') }; payload = success(mockState.achievements[index], 'Sample achievement updated') }
  } else if (/^\/admin\/achievements\/[^/]+$/.test(url) && method === 'delete') {
    const id = url.split('/').pop(); const index = mockState.achievements.findIndex((item) => item.id === id)
    if (index < 0) { status = 404; payload = error('Sample achievement was not found') } else { const [removed] = mockState.achievements.splice(index, 1); payload = success(removed, 'Sample achievement deleted') }
  } else if (/^\/admin\/achievements\/[^/]+\/visibility$/.test(url) && method === 'patch') {
    const id = url.split('/')[3]; const item = mockState.achievements.find((entry) => entry.id === id)
    if (!item) { status = 404; payload = error('Sample achievement was not found') } else { item.isVisible = JSON.parse(config.data || '{}').isVisible; payload = success(item, 'Sample achievement visibility updated') }
  } else if (url === '/admin/achievements/reorder' && method === 'patch') {
    const { items } = JSON.parse(config.data || '{}'); items?.forEach((entry) => { const item = mockState.achievements.find((row) => row.id === entry.id); if (item) item.order = entry.order }); mockState.achievements.sort((a, b) => (a.order || 0) - (b.order || 0)); payload = success(mockState.achievements, 'Sample achievements reordered')
  } else if (url === '/admin/career' && method === 'get') {
    payload = success(mockState.career, 'Sample career milestones loaded')
  } else if (url === '/admin/career' && method === 'post') {
    const body = JSON.parse(config.data || '{}')
    const item = { id: `career-${Date.now()}`, isVisible: true, order: mockState.career.length + 1, ...body }
    mockState.career.push(item)
    status = 201
    payload = success(item, 'Sample career milestone created')
  } else if (/^\/admin\/career\/[^/]+$/.test(url) && method === 'put') {
    const id = url.split('/').pop()
    const index = mockState.career.findIndex((item) => item.id === id)
    if (index < 0) { status = 404; payload = error('Sample career milestone was not found') }
    else { mockState.career[index] = { ...mockState.career[index], ...JSON.parse(config.data || '{}') }; payload = success(mockState.career[index], 'Sample career milestone updated') }
  } else if (/^\/admin\/career\/[^/]+$/.test(url) && method === 'delete') {
    const id = url.split('/').pop()
    const index = mockState.career.findIndex((item) => item.id === id)
    if (index < 0) { status = 404; payload = error('Sample career milestone was not found') }
    else { const [removed] = mockState.career.splice(index, 1); payload = success(removed, 'Sample career milestone deleted') }
  } else if (/^\/admin\/career\/[^/]+\/visibility$/.test(url) && method === 'patch') {
    const id = url.split('/')[3]
    const item = mockState.career.find((entry) => entry.id === id)
    if (!item) { status = 404; payload = error('Sample career milestone was not found') }
    else { item.isVisible = JSON.parse(config.data || '{}').isVisible; payload = success(item, 'Sample career visibility updated') }
  } else if (url === '/admin/career/reorder' && method === 'patch') {
    const { items } = JSON.parse(config.data || '{}')
    items?.forEach((entry) => { const item = mockState.career.find((row) => row.id === entry.id); if (item) item.order = entry.order })
    mockState.career.sort((a, b) => (a.order || 0) - (b.order || 0))
    payload = success(mockState.career, 'Sample career milestones reordered')
  } else if (url === '/admin/experience' && method === 'get') {
    payload = success(mockState.experience, 'Sample experience loaded')
  } else if (url === '/admin/experience' && method === 'post') {
    const body = JSON.parse(config.data || '{}')
    const item = { id: `exp-${Date.now()}`, isVisible: true, order: mockState.experience.length + 1, ...body }
    mockState.experience.push(item)
    status = 201
    payload = success(item, 'Sample experience created')
  } else if (/^\/admin\/experience\/[^/]+$/.test(url) && method === 'put') {
    const id = url.split('/').pop()
    const index = mockState.experience.findIndex((item) => item.id === id)
    if (index < 0) { status = 404; payload = error('Sample experience was not found') }
    else { mockState.experience[index] = { ...mockState.experience[index], ...JSON.parse(config.data || '{}') }; payload = success(mockState.experience[index], 'Sample experience updated') }
  } else if (/^\/admin\/experience\/[^/]+$/.test(url) && method === 'delete') {
    const id = url.split('/').pop()
    const index = mockState.experience.findIndex((item) => item.id === id)
    if (index < 0) { status = 404; payload = error('Sample experience was not found') }
    else { const [removed] = mockState.experience.splice(index, 1); payload = success(removed, 'Sample experience deleted') }
  } else if (/^\/admin\/experience\/[^/]+\/visibility$/.test(url) && method === 'patch') {
    const id = url.split('/')[3]
    const item = mockState.experience.find((entry) => entry.id === id)
    if (!item) { status = 404; payload = error('Sample experience was not found') }
    else { item.isVisible = JSON.parse(config.data || '{}').isVisible; payload = success(item, 'Sample experience visibility updated') }
  } else if (url === '/admin/experience/reorder' && method === 'patch') {
    const { items } = JSON.parse(config.data || '{}')
    items?.forEach((entry) => { const item = mockState.experience.find((row) => row.id === entry.id); if (item) item.order = entry.order })
    mockState.experience.sort((a, b) => (a.order || 0) - (b.order || 0))
    payload = success(mockState.experience, 'Sample experience reordered')
  } else if (url === '/blogs') {
    const query = new URL(config.url, 'http://mock.local').searchParams
    const search = query.get('search')
    const category = query.get('category')
    const tag = query.get('tag')
    const page = Number(query.get('page') || 1)
    const limit = Number(query.get('limit') || 10)
    let items = mockState.blogs.filter((item) => item.status === 'published' && item.isVisible)
    if (search) items = items.filter((item) => `${item.title} ${item.excerpt}`.toLowerCase().includes(search.toLowerCase()))
    if (category) items = items.filter((item) => item.category === category)
    if (tag) items = items.filter((item) => (item.tags || []).includes(tag))
    const totalPages = Math.max(1, Math.ceil(items.length / limit))
    payload = success(items.slice((page - 1) * limit, page * limit), 'Sample blog posts loaded', {
      page,
      limit,
      total: items.length,
      totalPages,
    })
  } else if (url.startsWith('/blogs/')) {
    const slug = decodeURIComponent(url.split('/').pop())
    const blog = mockState.blogs.find((item) => item.slug === slug)
    payload = blog
      ? success({ ...blog, related: [] }, 'Sample blog loaded')
      : error('Sample blog post was not found')
  } else if (url === '/resume/generate' && method === 'get') {
    const blob = new Blob(['%PDF-1.4 Sample generated resume'], { type: 'application/pdf' })
    return {
      data: blob,
      status: 200,
      statusText: 'OK',
      headers: {},
      config,
    }
  } else if (url === '/resume') {
    const active = mockState.resumes.find((item) => item.isActive)
    payload = active ? success(active, 'Sample active resume loaded') : error('No resume uploaded yet', 'NOT_FOUND',)
  } else if (url === '/admin/resumes' && method === 'get') {
    payload = success(mockState.resumes, 'Sample resumes loaded')
  } else if (url === '/admin/resumes' && method === 'post') {
    const body = JSON.parse(config.data || '{}')
    const resume = { id: `resume-${Date.now()}`, isActive: false, ...body }
    mockState.resumes.push(resume)
    status = 201
    payload = success(resume, 'Sample resume uploaded')
  } else if (/^\/admin\/resumes\/[^/]+\/activate$/.test(url) && method === 'patch') {
    const id = url.split('/')[3]
    mockState.resumes.forEach((resume) => { resume.isActive = resume.id === id })
    const active = mockState.resumes.find((resume) => resume.id === id)
    payload = active ? success(active, 'Sample resume activated') : error('Sample resume was not found')
  } else if (/^\/admin\/resumes\/[^/]+$/.test(url) && method === 'delete') {
    const id = url.split('/').pop()
    const resume = mockState.resumes.find((item) => item.id === id)
    if (!resume) { status = 404; payload = error('Sample resume was not found') }
    else if (resume.isActive) { status = 409; payload = error('The active resume cannot be deleted', 'CONFLICT') }
    else { mockState.resumes = mockState.resumes.filter((item) => item.id !== id); payload = success(null, 'Sample resume deleted') }
  } else if (url === '/admin/blogs' && method === 'get') {
    const query = new URL(config.url, 'http://mock.local').searchParams
    const search = query.get('search')
    const statusFilter = query.get('status')
    let items = mockState.blogs
    if (search) items = items.filter((item) => `${typeof item.title === 'object' ? item.title.en : item.title} ${item.category || ''}`.toLowerCase().includes(search.toLowerCase()))
    if (statusFilter) items = items.filter((item) => item.status === statusFilter)
    payload = success(items, 'Sample admin blogs loaded')
  } else if (url === '/admin/blogs' && method === 'post') {
    const body = JSON.parse(config.data || '{}')
    const blog = { id: `blog-${Date.now()}`, slug: (body.title?.en || 'sample-post').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, ''), status: 'draft', isVisible: true, readingTime: 3, publishedAt: body.status === 'published' ? new Date().toISOString() : null, ...body }
    mockState.blogs.push(blog)
    status = 201
    payload = success(blog, 'Sample blog created')
  } else if (/^\/admin\/blogs\/[^/]+$/.test(url) && method === 'get') {
    const id = url.split('/').pop()
    const blog = mockState.blogs.find((item) => item.id === id)
    payload = blog ? success(blog, 'Sample blog loaded') : error('Sample blog was not found')
  } else if (/^\/admin\/blogs\/[^/]+$/.test(url) && method === 'put') {
    const id = url.split('/').pop()
    const index = mockState.blogs.findIndex((item) => item.id === id)
    if (index < 0) { status = 404; payload = error('Sample blog was not found') }
    else { mockState.blogs[index] = { ...mockState.blogs[index], ...JSON.parse(config.data || '{}') }; payload = success(mockState.blogs[index], 'Sample blog updated') }
  } else if (/^\/admin\/blogs\/[^/]+\/status$/.test(url) && method === 'patch') {
    const id = url.split('/')[3]
    const blog = mockState.blogs.find((item) => item.id === id)
    if (!blog) { status = 404; payload = error('Sample blog was not found') }
    else { blog.status = JSON.parse(config.data || '{}').status; blog.publishedAt = blog.status === 'published' ? new Date().toISOString() : null; payload = success(blog, 'Sample blog status updated') }
  } else if (/^\/admin\/blogs\/[^/]+$/.test(url) && method === 'delete') {
    const id = url.split('/').pop()
    const index = mockState.blogs.findIndex((item) => item.id === id)
    if (index < 0) { status = 404; payload = error('Sample blog was not found') }
    else { const [removed] = mockState.blogs.splice(index, 1); payload = success(removed, 'Sample blog deleted') }
  } else if (url === '/settings/public') {
    payload = success(mockState.settings, 'Sample settings loaded')
  } else if (url === '/admin/settings' && method === 'get') {
    payload = success(mockState.settings, 'Sample admin settings loaded')
  } else if (url === '/admin/settings' && method === 'put') {
    mockState.settings = { ...mockState.settings, ...JSON.parse(config.data || '{}') }
    payload = success(mockState.settings, 'Sample settings updated')
  } else if (/^\/translations\/(en|te|hi)$/.test(url)) {
    const lang = url.split('/').pop()
    payload = success({ entries: mockState.translations[lang] || {} }, 'Sample translations loaded')
  } else if (/^\/admin\/translations\/(en|te|hi)$/.test(url) && method === 'get') {
    const lang = url.split('/').pop()
    payload = success({ entries: mockState.translations[lang] || {} }, 'Sample admin translations loaded')
  } else if (/^\/admin\/translations\/(en|te|hi)$/.test(url) && method === 'put') {
    const lang = url.split('/').pop()
    const entries = JSON.parse(config.data || '{}').entries || {}
    mockState.translations[lang] = { ...mockState.translations[lang], ...entries }
    payload = success({ entries: mockState.translations[lang] }, 'Sample translations updated')
  } else if (url === '/auth/login' && method === 'post') {
    const body = JSON.parse(config.data || '{}')
    if (body.email === 'disabled@example.com') {
      reject(config, 403, error('This account is disabled', 'ACCOUNT_DISABLED'))
    } else if (body.email === 'locked@example.com') {
      reject(config, 423, error('This account is locked until 10:00 AM', 'ACCOUNT_LOCKED'))
    } else if (body.email === 'forced@example.com' && body.password === 'Password123') {
      payload = success({
        accessToken: 'mock-forced-access-token',
        admin: { id: 'sample-forced-admin', name: 'Sample Forced Admin', email: 'forced@example.com', role: 'admin', mustChangePassword: true },
      }, 'Sample forced-password login confirmed')
    } else if (body.email !== 'sample@example.com' || body.password !== 'Password123') {
      reject(config, 401, error('Email or password is incorrect', 'INVALID_CREDENTIALS'))
    } else {
    payload = success({
      accessToken: 'mock-access-token',
      admin: { id: 'sample-admin', name: 'Sample Developer', email: 'sample@example.com', role: 'superadmin', mustChangePassword: false },
    }, 'Sample login confirmed')
    }
  } else if (url === '/auth/refresh' && method === 'post') {
    payload = success({ accessToken: 'mock-refreshed-access-token' }, 'Session refreshed')
  } else if (url === '/auth/me') {
    payload = success({ id: 'sample-admin', name: 'Sample Developer', email: 'sample@example.com', role: 'superadmin', mustChangePassword: false }, 'Sample session loaded')
  } else if (url === '/auth/logout' && method === 'post') {
    payload = success(null, 'Sample logout confirmed')
  } else if (url === '/auth/forgot-password' && method === 'post') {
    payload = success(null, 'If this email exists, a reset link was sent')
  } else if (url === '/auth/reset-password' && method === 'post') {
    payload = success(null, 'Password reset confirmed')
  } else if (url === '/auth/change-password' && method === 'patch') {
    payload = success(null, 'Password changed')
  } else if (url === '/admin/admins' && method === 'get') {
    payload = success(mockState.admins, 'Sample admin accounts loaded', {
      page: 1,
      limit: 10,
      total: mockState.admins.length,
      totalPages: 1,
    })
  } else if (url === '/admin/admins' && method === 'post') {
    const body = JSON.parse(config.data || '{}')
    const admin = {
      id: `admin-${Date.now()}`,
      name: body.name,
      email: body.email,
      role: 'admin',
      isActive: true,
      mustChangePassword: true,
    }
    mockState.admins.push(admin)
    status = 201
    payload = success(admin, 'Sample admin created')
  } else if (/^\/admin\/admins\/[^/]+\/status$/.test(url) && method === 'patch') {
    const id = url.split('/')[3]
    const body = JSON.parse(config.data || '{}')
    const admin = mockState.admins.find((item) => item.id === id)
    if (!admin) {
      status = 404
      payload = error('Sample admin account was not found')
    } else {
      admin.isActive = typeof body.isActive === 'boolean' ? body.isActive : !admin.isActive
      payload = success(admin, 'Sample admin status updated')
    }
  } else if (url === '/admin/expired-test') {
    expiredRequestCount += 1
    if (expiredRequestCount <= 2) {
      reject(config, 401, error('Access token expired', 'TOKEN_EXPIRED'))
    } else {
      payload = success({ refreshed: true }, 'Request replayed')
    }
  } else if (url === '/contact' && method === 'post') {
    const body = JSON.parse(config.data || '{}')
    if (body.email === 'limited@example.com') {
      status = 429
      payload = error('Too many messages, try again later', 'RATE_LIMITED')
    } else if (body.website) {
      status = 400
      payload = error('Submission rejected', 'BAD_REQUEST')
    } else {
      const message = { id: `msg-${Date.now()}`, type: body.type || 'contact', name: body.name, email: body.email, subject: body.subject, message: body.message, company: body.company || '', status: 'new', replies: [], createdAt: new Date().toISOString() }
      mockState.messages.unshift(message)
      mockState.notifications.unshift({ id: `notify-${Date.now()}`, type: 'message', title: 'New portfolio message', body: message.subject, link: '/admin/messages', isRead: false, createdAt: message.createdAt })
      status = 201
      payload = success(message, 'Sample message received')
    }
  } else if (url === '/admin/messages' && method === 'get') {
    const query = new URL(config.url, 'http://mock.local').searchParams
    const type = query.get('type')
    const statusFilter = query.get('status')
    const search = query.get('search')
    const page = Number(query.get('page') || 1)
    const limit = Number(query.get('limit') || 10)
    let items = mockState.messages
    if (type) items = items.filter((item) => item.type === type)
    if (statusFilter) items = items.filter((item) => item.status === statusFilter)
    if (search) items = items.filter((item) => `${item.name} ${item.email} ${item.subject} ${item.message}`.toLowerCase().includes(search.toLowerCase()))
    const totalPages = Math.max(1, Math.ceil(items.length / limit))
    payload = success(items.slice((page - 1) * limit, page * limit), 'Sample messages loaded', {
      page,
      limit,
      total: items.length,
      totalPages,
    })
  } else if (/^\/admin\/messages\/[^/]+$/.test(url) && method === 'get') {
    const id = url.split('/').pop()
    const message = mockState.messages.find((item) => item.id === id)
    payload = message ? success(message, 'Sample message loaded') : error('Sample message was not found')
  } else if (/^\/admin\/messages\/[^/]+\/status$/.test(url) && method === 'patch') {
    const id = url.split('/')[3]
    const message = mockState.messages.find((item) => item.id === id)
    if (!message) {
      status = 404
      payload = error('Sample message was not found')
    } else {
      message.status = JSON.parse(config.data || '{}').status
      payload = success(message, 'Sample message status updated')
    }
  } else if (/^\/admin\/messages\/[^/]+\/reply$/.test(url) && method === 'post') {
    const id = url.split('/')[3]
    const message = mockState.messages.find((item) => item.id === id)
    if (!message) {
      status = 404
      payload = error('Sample message was not found')
    } else if (message.email === 'emailfailed@example.com') {
      status = 502
      payload = error('The reply email could not be sent', 'EMAIL_FAILED')
    } else if (message.email === 'emailoff@example.com') {
      status = 503
      payload = error('Email delivery is not configured', 'EMAIL_NOT_CONFIGURED')
    } else {
      const body = JSON.parse(config.data || '{}')
      message.replies.push({ message: body.message, createdAt: new Date().toISOString() })
      message.status = 'replied'
      payload = success(message, 'Sample reply sent')
    }
  } else if (/^\/admin\/messages\/[^/]+$/.test(url) && method === 'delete') {
    const id = url.split('/').pop()
    const index = mockState.messages.findIndex((item) => item.id === id)
    if (index < 0) {
      status = 404
      payload = error('Sample message was not found')
    } else {
      const [removed] = mockState.messages.splice(index, 1)
      payload = success(removed, 'Sample message deleted')
    }
  } else if (url === '/admin/notifications/unread-count') {
    const count = mockState.notifications.filter((item) => !item.isRead).length
    payload = success({ count }, 'Sample unread notification count')
  } else if (url === '/admin/notifications' && method === 'get') {
    const query = new URL(config.url, 'http://mock.local').searchParams
    const page = Number(query.get('page') || 1)
    const limit = Number(query.get('limit') || 10)
    const unreadOnly = query.get('unreadOnly') === 'true'
    let items = mockState.notifications
    if (unreadOnly) items = items.filter((item) => !item.isRead)
    const totalPages = Math.max(1, Math.ceil(items.length / limit))
    payload = success(items.slice((page - 1) * limit, page * limit), 'Sample notifications loaded', {
      page,
      limit,
      total: items.length,
      totalPages,
    })
  } else if (/^\/admin\/notifications\/[^/]+\/read$/.test(url) && method === 'patch') {
    const id = url.split('/')[3]
    const notification = mockState.notifications.find((item) => item.id === id)
    if (!notification) {
      status = 404
      payload = error('Sample notification was not found')
    } else {
      notification.isRead = true
      payload = success(notification, 'Sample notification marked as read')
    }
  } else if (url === '/admin/notifications/read-all' && method === 'patch') {
    mockState.notifications.forEach((item) => { item.isRead = true })
    payload = success(null, 'All sample notifications marked as read')
  } else if (url === '/ai/chat' && method === 'post') {
    const body = JSON.parse(config.data || '{}')
    payload = success({ reply: `Sample portfolio assistant reply: ${body.message || 'I can help with portfolio topics.'}` }, 'Sample AI reply')
  } else if (url === '/ai/explain-project' && method === 'post') {
    const body = JSON.parse(config.data || '{}')
    payload = success({ answer: `Sample ${body.aspect || 'project'} explanation for ${body.slug || 'this project'}.` }, 'Sample project explanation')
  } else if (url === '/ai/career-guidance' && method === 'post') {
    payload = success({
      summary: 'Sample career guidance based on the submitted goals and skills.',
      recommendedTopics: ['React fundamentals', 'APIs', 'System design'],
      technologies: ['JavaScript', 'React', 'Node.js'],
      roadmap: [
        { phase: 'Phase 1', description: 'Strengthen sample fundamentals.' },
        { phase: 'Phase 2', description: 'Build sample projects.' },
        { phase: 'Phase 3', description: 'Prepare for sample interviews.' },
      ],
    }, 'Sample career guidance')
  } else if (url === '/admin/ai/draft' && method === 'post') {
    const body = JSON.parse(config.data || '{}')
    payload = success({ draft: `Sample ${body.kind || 'content'} draft based on: ${body.notes || 'portfolio context'}` }, 'Sample draft generated')
  } else if (url === '/admin/ai/knowledge' && method === 'get') {
    payload = success(mockState.aiKnowledge, 'Sample AI knowledge loaded')
  } else if (url === '/admin/ai/knowledge' && method === 'post') {
    const body = JSON.parse(config.data || '{}')
    const item = { id: `knowledge-${Date.now()}`, isVisible: true, ...body }
    mockState.aiKnowledge.push(item)
    status = 201
    payload = success(item, 'Sample knowledge created')
  } else if (/^\/admin\/ai\/knowledge\/[^/]+$/.test(url) && method === 'put') {
    const id = url.split('/').pop()
    const index = mockState.aiKnowledge.findIndex((item) => item.id === id)
    if (index < 0) { status = 404; payload = error('Sample knowledge was not found') }
    else { mockState.aiKnowledge[index] = { ...mockState.aiKnowledge[index], ...JSON.parse(config.data || '{}') }; payload = success(mockState.aiKnowledge[index], 'Sample knowledge updated') }
  } else if (/^\/admin\/ai\/knowledge\/[^/]+$/.test(url) && method === 'delete') {
    const id = url.split('/').pop()
    const index = mockState.aiKnowledge.findIndex((item) => item.id === id)
    if (index < 0) { status = 404; payload = error('Sample knowledge was not found') }
    else { const [removed] = mockState.aiKnowledge.splice(index, 1); payload = success(removed, 'Sample knowledge deleted') }
  } else if (/^\/admin\/ai\/knowledge\/[^/]+\/visibility$/.test(url) && method === 'patch') {
    const id = url.split('/')[5]
    const item = mockState.aiKnowledge.find((entry) => entry.id === id)
    if (!item) { status = 404; payload = error('Sample knowledge was not found') }
    else { item.isVisible = JSON.parse(config.data || '{}').isVisible; payload = success(item, 'Sample knowledge visibility updated') }
  } else if (url === '/admin/analytics/summary' && method === 'get') {
    payload = success({
      page_view: 67,
      project_view: 24,
      blog_view: 15,
      resume_download: 6,
      github_click: 9,
      linkedin_click: 5,
      topProjects: [{ slug: 'sample-ai-dashboard', count: 14 }],
      topBlogs: [{ slug: 'welcome-to-the-sample-blog', count: 11 }],
    }, 'Sample analytics summary')
  } else if (url === '/admin/analytics/timeseries' && method === 'get') {
    const query = new URL(config.url, 'http://mock.local').searchParams
    const type = query.get('type') || 'page_view'
    payload = success(mockState.analyticsEvents.filter((item) => item.type === type).map((item) => ({ date: item.date, count: item.count })), `Sample ${type} timeseries`)
  } else if (url === '/admin/activity-logs' && method === 'get') {
    const query = new URL(config.url, 'http://mock.local').searchParams
    const page = Number(query.get('page') || 1)
    const limit = Number(query.get('limit') || 10)
    const actor = query.get('actor')
    const action = query.get('action')
    let items = mockState.activityLogs
    if (actor) items = items.filter((item) => `${item.actorName}`.toLowerCase().includes(actor.toLowerCase()))
    if (action) items = items.filter((item) => item.action.toLowerCase().includes(action.toLowerCase()))
    const totalPages = Math.max(1, Math.ceil(items.length / limit))
    payload = success(items.slice((page - 1) * limit, page * limit), 'Sample activity logs', { page, limit, total: items.length, totalPages })
  } else if (url === '/admin/content-versions' && method === 'get') {
    const query = new URL(config.url, 'http://mock.local').searchParams
    const model = query.get('model')
    const docId = query.get('docId')
    const items = mockState.contentVersions.filter((item) => (!model || item.model.toLowerCase() === model.toLowerCase()) && (!docId || item.docId === docId))
    payload = success(items.length ? items : mockState.contentVersions, 'Sample content versions')
  } else if (url === '/admin/content-versions/compare' && method === 'get') {
    const a = mockState.contentVersions[0].snapshot
    const b = mockState.contentVersions[1].snapshot
    payload = success({ a, b, changedFields: ['level'] }, 'Sample version comparison')
  } else if (/^\/admin\/content-versions\/[^/]+\/restore$/.test(url) && method === 'post') {
    payload = success({ restored: true }, 'Current state saved and sample version restored')
  } else if (url === '/analytics/track' && method === 'post') {
    const body = JSON.parse(config.data || '{}')
    const date = new Date().toISOString().slice(0, 10)
    const existing = mockState.analyticsEvents.find((item) => item.type === body.type && item.date === date)
    if (existing) existing.count += 1
    else mockState.analyticsEvents.push({ type: body.type, date, count: 1 })
    payload = success({ tracked: true }, 'Sample analytics event tracked')
  } else {
    payload = success([], 'Mock sample data')
  }

  return {
    data: payload,
    status,
    statusText: status === 201 ? 'Created' : 'OK',
    headers: {},
    config,
  }
}

if (import.meta.env.VITE_USE_MOCK === 'true') {
  console.warn('[Mock API] Mock mode is on. Using clearly labeled sample data.')
}
