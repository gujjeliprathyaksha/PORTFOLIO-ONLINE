const Joi = require('joi');
const { language, objectId } = require('./common');

const projectText = Joi.object({
  en: Joi.string().max(5000),
  te: Joi.string().max(5000),
  hi: Joi.string().max(5000),
}).min(1);

const projectChallenge = Joi.object({
  challenge: projectText.required(),
  solution: projectText.required(),
});

const contentAssetFields = {
  url: Joi.string().uri({ scheme: ['http', 'https'] }).required(),
  publicId: Joi.string().pattern(/^[A-Za-z0-9_./-]+$/).max(250).required(),
  format: Joi.string().trim().lowercase().max(30).required(),
  bytes: Joi.number().integer().min(0).required(),
  alt: Joi.string().max(300).allow(''),
  width: Joi.number().integer().min(0),
  height: Joi.number().integer().min(0),
};
const workspaceSupportingDocument = Joi.object({
  ...contentAssetFields,
  resourceType: Joi.string().valid('image', 'raw').required(),
  isPublic: Joi.boolean().default(false),
}).required();

const certificateImage = Joi.object({
  ...contentAssetFields,
  resourceType: Joi.string().valid('image').required(),
}).allow(null);

const certificateFile = Joi.object({
  ...contentAssetFields,
  resourceType: Joi.string().valid('image', 'raw').required(),
  format: Joi.string().trim().lowercase().valid('pdf').required(),
}).allow(null);

const achievementImage = Joi.object({
  ...contentAssetFields,
  resourceType: Joi.string().valid('image').required(),
}).allow(null);

const educationFields = {
  level: Joi.string().valid('school', 'intermediate', 'graduation', 'postgraduation', 'other'),
  institution: Joi.string().trim().min(1).max(200),
  boardOrUniversity: Joi.string().max(200),
  course: projectText,
  department: Joi.string().max(200),
  startYear: Joi.number().integer().min(1900).max(2200),
  endYear: Joi.number().integer().min(1900).max(2200).allow(null),
  grade: Joi.string().max(100),
  gradeType: Joi.string().valid('cgpa', 'percentage', 'grade'),
  achievements: Joi.array().items(projectText).max(50),
  description: projectText,
  order: Joi.number().integer().min(0),
  isVisible: Joi.boolean(),
};

const certificateFields = {
  title: projectText,
  issuer: Joi.string().trim().min(1).max(200),
  issueDate: Joi.date().iso(),
  expiryDate: Joi.date().iso().allow(null),
  credentialId: Joi.string().max(200),
  verificationUrl: Joi.string().uri({ scheme: ['http', 'https'] }).allow(''),
  image: certificateImage,
  file: certificateFile,
  category: Joi.string().max(100),
  order: Joi.number().integer().min(0),
  isVisible: Joi.boolean(),
};

const achievementFields = {
  title: projectText,
  type: Joi.string().valid('hackathon', 'training', 'award', 'competition', 'milestone'),
  date: Joi.date().iso(),
  organization: Joi.string().max(200),
  description: projectText,
  image: achievementImage,
  order: Joi.number().integer().min(0),
  isVisible: Joi.boolean(),
};

const careerMilestoneFields = {
  type: Joi.string().valid(
    'course_completed',
    'currently_learning',
    'goal_completed',
    'upcoming_goal',
    'milestone',
  ),
  title: projectText,
  description: projectText,
  progress: Joi.number().min(0).max(100),
  date: Joi.date().iso(),
  targetDate: Joi.date().iso().allow(null),
  timezone: Joi.string().trim().pattern(/^[A-Za-z0-9_+\-/]{1,100}$/).default('UTC'),
  order: Joi.number().integer().min(0),
  isVisible: Joi.boolean(),
};

const experienceFields = {
  type: Joi.string().valid('internship', 'training', 'work', 'freelance'),
  organization: Joi.string().trim().min(1).max(200),
  role: projectText,
  location: Joi.string().max(200),
  startDate: Joi.date().iso(),
  endDate: Joi.date().iso().allow(null),
  isCurrent: Joi.boolean(),
  responsibilities: Joi.array().items(projectText).max(50),
  technologies: Joi.array().items(Joi.string().trim().min(1).max(100)).max(50),
  order: Joi.number().integer().min(0),
  isVisible: Joi.boolean(),
};

const resumeFile = Joi.object({
  url: Joi.string().uri({ scheme: ['http', 'https'] }).required(),
  publicId: Joi.string().pattern(/^portfolio\/resumes\/[A-Za-z0-9_./-]+$/).max(250).required(),
  resourceType: Joi.string().valid('image', 'raw').required(),
  format: Joi.string().trim().lowercase().valid('pdf').required(),
  bytes: Joi.number().integer().min(0).required(),
  alt: Joi.string().max(300).allow(''),
});

const blogFields = {
  title: Joi.object({
    en: Joi.string().trim().min(1).max(200).required(),
    te: Joi.string().max(200),
    hi: Joi.string().max(200),
  }).min(1),
  excerpt: Joi.object({
    en: Joi.string().max(10000),
    te: Joi.string().max(10000),
    hi: Joi.string().max(10000),
  }).min(1),
  content: Joi.object({
    en: Joi.string().max(100000),
    te: Joi.string().max(100000),
    hi: Joi.string().max(100000),
  }).min(1),
  coverImage: Joi.object({
    ...contentAssetFields,
    resourceType: Joi.string().valid('image').required(),
  }).allow(null),
  category: Joi.string().trim().min(1).max(100),
  tags: Joi.array().items(Joi.string().trim().min(1).max(50)).max(50),
  status: Joi.string().valid('draft', 'published'),
  publishedAt: Joi.date().iso().allow(null),
  seo: Joi.object({
    title: Joi.object({
      en: Joi.string().max(300),
      te: Joi.string().max(300),
      hi: Joi.string().max(300),
    }).min(1),
    description: Joi.object({
      en: Joi.string().max(5000),
      te: Joi.string().max(5000),
      hi: Joi.string().max(5000),
    }).min(1),
    socialImageUrl: Joi.string().uri({ scheme: ['http', 'https'] }).allow(''),
  }).min(1),
};

const validEducationYears = (value, helpers) => (
  value.endYear !== undefined
    && value.endYear !== null
    && value.startYear !== undefined
    && value.endYear < value.startYear
    ? helpers.error('any.invalid', { message: 'endYear must be greater than or equal to startYear' })
    : value
);

const validCertificateDates = (value, helpers) => (
  value.issueDate
    && value.expiryDate
    && new Date(value.expiryDate) < new Date(value.issueDate)
    ? helpers.error('any.invalid', { message: 'expiryDate must be on or after issueDate' })
    : value
);

const validCareerMilestone = (value, helpers) => {
  if (value.type === 'currently_learning' && value.progress === undefined) {
    return helpers.error('any.invalid');
  }
  if (value.type === 'upcoming_goal' && !value.targetDate) {
    return helpers.error('any.invalid');
  }
  if (value.date && value.targetDate && new Date(value.targetDate) < new Date(value.date)) {
    return helpers.error('any.invalid');
  }
  return value;
};

const validExperienceDates = (value, helpers) => {
  if (value.isCurrent === true && value.endDate !== undefined && value.endDate !== null) {
    return helpers.error('any.invalid');
  }
  if (
    value.isCurrent === false
    && value.endDate !== undefined
    && value.endDate !== null
    && value.startDate
    && new Date(value.endDate) < new Date(value.startDate)
  ) {
    return helpers.error('any.invalid');
  }
  if (value.isCurrent === false && value.endDate === null) {
    return helpers.error('any.invalid');
  }
  return value;
};

const safeHttpUrl = Joi.string().uri({ scheme: ['http', 'https'] }).custom((value, helpers) => {
  try {
    const url = new URL(value);
    if (!['http:', 'https:'].includes(url.protocol)
      || url.username
      || url.password
      || url.hostname === 'localhost'
      || url.hostname.endsWith('.localhost')) {
      return helpers.error('any.invalid');
    }
    if (/^(?:127\.|10\.|192\.168\.|169\.254\.|172\.(?:1[6-9]|2\d|3[01])\.)/.test(url.hostname)) {
      return helpers.error('any.invalid');
    }
    return value;
  } catch (_error) {
    return helpers.error('any.invalid');
  }
}).allow('');

const safeProjectAsset = Joi.object({
  url: safeHttpUrl.required(),
  publicId: Joi.string().pattern(/^portfolio\/projects\/[A-Za-z0-9_./-]+$/).max(250).required(),
  resourceType: Joi.string().valid('image').required(),
  format: Joi.string().lowercase().valid('jpg', 'jpeg', 'png', 'webp').required(),
  bytes: Joi.number().integer().min(1).max(5 * 1024 * 1024).required(),
  alt: Joi.string().max(300).allow(''),
  width: Joi.number().integer().min(1).max(10000),
  height: Joi.number().integer().min(1).max(10000),
});

const projectFields = {
  title: Joi.object({
    en: Joi.string().trim().min(1).max(200).required(),
    te: Joi.string().max(200),
    hi: Joi.string().max(200),
  }).min(1),
  shortDescription: projectText,
  description: projectText,
  category: Joi.string().trim().min(1).max(100),
  techStack: Joi.array().items(Joi.string().trim().min(1).max(100)).max(50),
  features: Joi.array().items(projectText).max(50),
  challenges: Joi.array().items(projectChallenge).max(50),
  architecture: projectText,
  caseStudy: projectText,
  screenshots: Joi.array().items(safeProjectAsset).max(8),
  architectureImage: safeProjectAsset.allow(null),
  githubUrl: safeHttpUrl,
  liveUrl: safeHttpUrl,
  status: Joi.string().valid('completed', 'in-progress'),
  startDate: Joi.date().iso().allow(null),
  endDate: Joi.date().iso().allow(null),
  isFeatured: Joi.boolean(),
  isVisible: Joi.boolean(),
  publicationStatus: Joi.string().valid('draft', 'published'),
  publishedAt: Joi.date().iso().allow(null),
  order: Joi.number().integer().min(0),
  seo: Joi.object({
    title: projectText,
    description: projectText,
    socialImageUrl: Joi.string().uri({ scheme: ['http', 'https'] }).allow(''),
  }).min(1),
};

const workspaceAssetPublicId = Joi.string()
  .pattern(/^portfolio\/workspaces\/(?:[a-f0-9]{24}|[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12})\/[A-Za-z0-9_./-]+$/i)
  .max(250)
  .required();
const workspaceProjectAsset = safeProjectAsset.keys({
  publicId: workspaceAssetPublicId,
});
const workspaceProjectFields = {
  ...projectFields,
  screenshots: Joi.array().items(workspaceProjectAsset).max(8),
  architectureImage: workspaceProjectAsset.allow(null),
  thumbnail: workspaceProjectAsset.keys({
    resourceType: Joi.string().valid('image').required(),
  }).allow(null),
};
const workspaceResumeFile = resumeFile.keys({
  publicId: workspaceAssetPublicId,
});

const localizedText = Joi.object({
  en: Joi.string().max(5000),
  te: Joi.string().max(5000),
  hi: Joi.string().max(5000),
}).min(1);

const asset = Joi.object({
  url: Joi.string().uri({ scheme: ['http', 'https'] }).allow(''),
  publicId: Joi.string().pattern(/^[A-Za-z0-9_./-]*$/).max(250).allow(''),
  resourceType: Joi.string().valid('image', 'raw', 'video'),
  alt: Joi.string().max(300).allow(''),
  width: Joi.number().integer().min(0),
  height: Joi.number().integer().min(0),
  format: Joi.string().max(30).allow(''),
  bytes: Joi.number().integer().min(0),
}).allow(null);

const socialLink = Joi.object({
  platform: Joi.string().valid('github', 'linkedin', 'twitter', 'youtube', 'instagram', 'website', 'other').required(),
  url: Joi.string().uri({ scheme: ['http', 'https'] }).required(),
  label: Joi.string().max(100).allow(''),
}).custom((value, helpers) => {
  if (value.platform !== 'linkedin') return value;
  try {
    const url = new URL(value.url);
    const hostname = url.hostname.toLowerCase();
    if (url.protocol !== 'https:' || (
      hostname !== 'linkedin.com' && !hostname.endsWith('.linkedin.com')
    )) {
      return helpers.error('any.invalid');
    }
    return value;
  } catch (_error) {
    return helpers.error('any.invalid');
  }
});

const skillFields = {
  name: Joi.string().trim().min(1).max(100),
  category: Joi.string().valid('frontend', 'backend', 'database', 'programming', 'tools', 'soft'),
  level: Joi.number().integer().min(0).max(100),
  levelLabel: Joi.string().valid('beginner', 'intermediate', 'advanced', 'expert'),
  status: Joi.string().valid('using', 'learning', 'mastered'),
  icon: Joi.string().pattern(/^[A-Za-z0-9_-]*$/).max(80),
  order: Joi.number().integer().min(0),
  isVisible: Joi.boolean(),
};

const skillCreate = Joi.object({
  ...skillFields,
  name: skillFields.name.required(),
  category: skillFields.category.required(),
  level: skillFields.level.required(),
  levelLabel: skillFields.levelLabel.required(),
  status: skillFields.status.required(),
  order: skillFields.order.default(0),
  isVisible: skillFields.isVisible.default(true),
});

const profile = {
  fullName: Joi.string().trim().min(1).max(150),
  headline: localizedText,
  introduction: localizedText,
  careerObjective: localizedText,
  summary: localizedText,
  location: Joi.string().max(200),
  languagesKnown: Joi.array().items(Joi.string().trim().min(1).max(60)).max(30),
  email: Joi.string().email().max(254).allow(''),
  phone: Joi.string().pattern(/^[+0-9().\s-]*$/).max(40).allow(''),
  showPhone: Joi.boolean(),
  photo: asset,
  socialLinks: Joi.array().items(socialLink).max(30),
  isDiscoverable: Joi.boolean(),
  isFeatured: Joi.boolean(),
  seo: Joi.object({
    title: localizedText,
    description: localizedText,
    keywords: Joi.array().items(Joi.string().trim().min(1).max(100)).max(30).unique(),
    ogImage: asset,
  }).min(1),
};

const settings = {
  siteTitle: localizedText,
  defaultLanguage: language,
  enabledLanguages: Joi.array().items(language).min(1).unique(),
  theme: Joi.object({
    defaultMode: Joi.string().valid('dark', 'light'),
    accentColor: Joi.string().pattern(/^#(?:[0-9A-Fa-f]{3}|[0-9A-Fa-f]{6})$/),
    fontFamily: Joi.string().valid('system', 'serif', 'sans'),
    radius: Joi.string().valid('small', 'medium', 'large'),
  }).min(1),
  publishing: Joi.object({
    robotsIndex: Joi.boolean(),
    sitemapEnabled: Joi.boolean(),
    discoveryEnabled: Joi.boolean(),
  }).min(1),
  seo: Joi.object({
    title: localizedText,
    description: localizedText,
    socialImageUrl: Joi.string().uri({ scheme: ['http', 'https'] }).allow(''),
  }).min(1),
  githubUsername: Joi.string().pattern(/^[A-Za-z0-9-]*$/).max(39),
  features: Joi.object({
    blog: Joi.boolean(),
    terminal: Joi.boolean(),
    voice: Joi.boolean(),
    github: Joi.boolean(),
    aiAssistant: Joi.boolean(),
  }).min(1),
  contact: Joi.object({
    notificationEmail: Joi.string().email().max(254).allow(''),
  }).min(1),
  resume: Joi.object({
    defaultTemplate: Joi.string().pattern(/^[A-Za-z0-9_-]{1,50}$/),
    showEmail: Joi.boolean(),
    showPhone: Joi.boolean(),
  }).min(1),
  aiSettings: Joi.object({
    assistantName: Joi.string().trim().min(1).max(100),
    extraInstructions: Joi.string().max(5000),
    maxHistory: Joi.number().integer().min(1).max(100),
  }).min(1),
};

const publishFields = {
  status: Joi.string().valid('draft', 'published'),
  publishedAt: Joi.date().iso().allow(null),
  isVisible: Joi.boolean(),
  order: Joi.number().integer().min(0),
};

const testimonialFields = {
  name: Joi.string().trim().min(1).max(150),
  role: localizedText,
  company: Joi.string().trim().max(200).allow(''),
  quote: localizedText,
  avatar: Joi.object({
    ...contentAssetFields,
    resourceType: Joi.string().valid('image').required(),
  }).allow(null),
  rating: Joi.number().integer().min(1).max(5).allow(null),
  ...publishFields,
};

const serviceFields = {
  title: Joi.object({
    en: Joi.string().trim().min(1).max(200).required(),
    te: Joi.string().trim().max(200),
    hi: Joi.string().trim().max(200),
  }).min(1),
  summary: localizedText,
  description: localizedText,
  icon: Joi.string().pattern(/^[A-Za-z0-9_-]*$/).max(80),
  ...publishFields,
};

const customSectionFields = {
  key: Joi.string().trim().lowercase().pattern(/^[a-z0-9]+(?:[-_][a-z0-9]+)*$/).max(100),
  title: Joi.object({
    en: Joi.string().trim().min(1).max(200).required(),
    te: Joi.string().trim().max(200),
    hi: Joi.string().trim().max(200),
  }).min(1),
  content: localizedText,
  ...publishFields,
};

const linkedinUrl = Joi.string().uri({ scheme: ['https'] }).custom((value, helpers) => {
  try {
    const url = new URL(value);
    const hostname = url.hostname.toLowerCase();
    if (hostname !== 'linkedin.com' && !hostname.endsWith('.linkedin.com')) {
      return helpers.error('any.invalid');
    }
    return value;
  } catch (_error) {
    return helpers.error('any.invalid');
  }
}).max(500);

const linkedinExperience = Joi.object({
  type: Joi.string().valid('internship', 'training', 'work', 'freelance').required(),
  organization: Joi.string().trim().min(1).max(200).required(),
  role: Joi.string().trim().min(1).max(500).required(),
  location: Joi.string().trim().max(200).allow(''),
  startDate: Joi.date().iso().required(),
  endDate: Joi.date().iso().allow(null),
  isCurrent: Joi.boolean().default(false),
  responsibilities: Joi.array().items(Joi.string().trim().min(1).max(500)).max(50),
  technologies: Joi.array().items(Joi.string().trim().min(1).max(100)).max(50),
});

const linkedinEducation = Joi.object({
  level: Joi.string().valid('school', 'intermediate', 'graduation', 'postgraduation', 'other').required(),
  institution: Joi.string().trim().min(1).max(200).required(),
  boardOrUniversity: Joi.string().trim().max(200).allow(''),
  course: Joi.string().trim().max(500).allow(''),
  department: Joi.string().trim().max(200).allow(''),
  startYear: Joi.number().integer().min(1900).max(2200).required(),
  endYear: Joi.number().integer().min(1900).max(2200).allow(null),
  grade: Joi.string().trim().max(100).allow(''),
  gradeType: Joi.string().valid('cgpa', 'percentage', 'grade'),
});

const linkedinSkill = Joi.object({
  name: Joi.string().trim().min(1).max(100).required(),
  category: Joi.string().valid('frontend', 'backend', 'database', 'programming', 'tools', 'soft').required(),
  level: Joi.number().integer().min(0).max(100).required(),
  levelLabel: Joi.string().valid('beginner', 'intermediate', 'advanced', 'expert').required(),
  status: Joi.string().valid('using', 'learning', 'mastered').required(),
});

const linkedinManualPayload = Joi.object({
  linkedinUrl: linkedinUrl.required(),
  profile: Joi.object({
    headline: Joi.string().trim().max(500).allow(''),
    summary: Joi.string().trim().max(5000).allow(''),
    location: Joi.string().trim().max(200).allow(''),
  }).optional(),
  experience: Joi.array().items(linkedinExperience).max(100).default([]),
  education: Joi.array().items(linkedinEducation).max(100).default([]),
  skills: Joi.array().items(linkedinSkill).max(100).default([]),
});

const schemas = {
  linkedinPreview: {
    body: linkedinManualPayload,
  },
  linkedinImport: {
    body: linkedinManualPayload.append({
      approved: Joi.boolean().valid(true).required(),
      reviewedAt: Joi.date().iso().required(),
    }),
  },
  testimonialList: {
    query: Joi.object({
      page: Joi.number().integer().min(1).default(1),
      limit: Joi.number().integer().min(1).max(50).default(10),
    }),
  },
  testimonialAdminList: {
    query: Joi.object({
      status: publishFields.status,
      isVisible: publishFields.isVisible,
    }),
  },
  testimonialCreate: {
    body: Joi.object({
      ...testimonialFields,
      name: testimonialFields.name.required(),
      quote: testimonialFields.quote.required(),
    }).min(1),
  },
  testimonialUpdate: {
    params: Joi.object({ id: objectId.required() }),
    body: Joi.object(testimonialFields).min(1),
  },
  testimonialId: { params: Joi.object({ id: objectId.required() }) },
  testimonialStatus: {
    params: Joi.object({ id: objectId.required() }),
    body: Joi.object({
      status: publishFields.status.required(),
      publishedAt: publishFields.publishedAt,
    }).min(1),
  },
  testimonialVisibility: {
    params: Joi.object({ id: objectId.required() }),
    body: Joi.object({ isVisible: Joi.boolean().required() }),
  },
  serviceList: {
    query: Joi.object({
      page: Joi.number().integer().min(1).default(1),
      limit: Joi.number().integer().min(1).max(50).default(10),
    }),
  },
  serviceAdminList: {
    query: Joi.object({
      status: publishFields.status,
      isVisible: publishFields.isVisible,
    }),
  },
  serviceCreate: {
    body: Joi.object({
      ...serviceFields,
      title: serviceFields.title.required(),
    }).min(1),
  },
  serviceUpdate: {
    params: Joi.object({ id: objectId.required() }),
    body: Joi.object(serviceFields).min(1),
  },
  serviceId: { params: Joi.object({ id: objectId.required() }) },
  serviceSlug: {
    params: Joi.object({
      slug: Joi.string().pattern(/^[a-z0-9]+(?:-[a-z0-9]+)*$/).required(),
    }),
  },
  serviceStatus: {
    params: Joi.object({ id: objectId.required() }),
    body: Joi.object({
      status: publishFields.status.required(),
      publishedAt: publishFields.publishedAt,
    }).min(1),
  },
  serviceVisibility: {
    params: Joi.object({ id: objectId.required() }),
    body: Joi.object({ isVisible: Joi.boolean().required() }),
  },
  customSectionList: {
    query: Joi.object({
      page: Joi.number().integer().min(1).default(1),
      limit: Joi.number().integer().min(1).max(50).default(10),
    }),
  },
  customSectionAdminList: {
    query: Joi.object({
      status: publishFields.status,
      isVisible: publishFields.isVisible,
    }),
  },
  customSectionCreate: {
    body: Joi.object({
      ...customSectionFields,
      key: customSectionFields.key.required(),
      title: customSectionFields.title.required(),
      content: localizedText.required(),
    }).min(1),
  },
  customSectionUpdate: {
    params: Joi.object({ id: objectId.required() }),
    body: Joi.object(customSectionFields).min(1),
  },
  customSectionId: { params: Joi.object({ id: objectId.required() }) },
  customSectionKey: {
    params: Joi.object({
      key: Joi.string().pattern(/^[a-z0-9]+(?:[-_][a-z0-9]+)*$/).required(),
    }),
  },
  customSectionStatus: {
    params: Joi.object({ id: objectId.required() }),
    body: Joi.object({
      status: publishFields.status.required(),
      publishedAt: publishFields.publishedAt,
    }).min(1),
  },
  customSectionVisibility: {
    params: Joi.object({ id: objectId.required() }),
    body: Joi.object({ isVisible: Joi.boolean().required() }),
  },
  skillList: {
    query: Joi.object({
      q: Joi.string().trim().max(100),
      category: skillFields.category,
      status: skillFields.status,
      levelLabel: skillFields.levelLabel,
      isVisible: skillFields.isVisible,
    }),
  },
  projectList: {
    query: Joi.object({
      search: Joi.string().trim().max(100),
      category: Joi.string().trim().max(100),
      tech: Joi.string().trim().max(100),
      featured: Joi.boolean(),
      page: Joi.number().integer().min(1).default(1),
      limit: Joi.number().integer().min(1).max(50).default(10),
    }),
  },
  projectAdminList: {
    query: Joi.object({
      q: Joi.string().trim().max(100),
      category: Joi.string().trim().max(100),
      status: Joi.string().valid('completed', 'in-progress'),
      isVisible: Joi.boolean(),
      isFeatured: Joi.boolean(),
    }),
  },
  projectSlug: {
    params: Joi.object({
      slug: Joi.string().pattern(/^[a-z0-9]+(?:-[a-z0-9]+)*$/).required(),
    }),
  },
  projectCreate: {
    body: Joi.object({
      ...projectFields,
      title: projectFields.title.required(),
      category: projectFields.category.required(),
      status: projectFields.status.required(),
    }).min(1),
  },
  projectUpdate: {
    params: Joi.object({ id: objectId.required() }),
    body: Joi.object(projectFields).min(1),
  },
  projectId: { params: Joi.object({ id: objectId.required() }) },
  projectVisibility: {
    params: Joi.object({ id: objectId.required() }),
    body: Joi.object({ isVisible: Joi.boolean().required() }),
  },
  projectPublication: {
    params: Joi.object({ id: objectId.required() }),
    body: Joi.object({
      publicationStatus: Joi.string().valid('draft', 'published').required(),
      publishedAt: Joi.date().iso().allow(null),
    }).required(),
  },
  educationList: {
    query: Joi.object({
      level: educationFields.level,
      isVisible: educationFields.isVisible,
    }),
  },
  educationAdminList: {
    query: Joi.object({
      level: educationFields.level,
      isVisible: educationFields.isVisible,
    }),
  },
  educationCreate: {
    body: Joi.object({
      ...educationFields,
      level: educationFields.level.required(),
      institution: educationFields.institution.required(),
      startYear: educationFields.startYear.required(),
    }).min(1).custom(validEducationYears),
  },
  educationUpdate: {
    params: Joi.object({ id: objectId.required() }),
    body: Joi.object(educationFields).min(1).custom(validEducationYears),
  },
  educationId: { params: Joi.object({ id: objectId.required() }) },
  educationVisibility: {
    params: Joi.object({ id: objectId.required() }),
    body: Joi.object({ isVisible: Joi.boolean().required() }),
  },
  certificateList: {
    query: Joi.object({
      q: Joi.string().trim().max(100),
      category: Joi.string().trim().max(100),
      isVisible: Joi.boolean(),
    }),
  },
  certificateCreate: {
    body: Joi.object({
      ...certificateFields,
      title: certificateFields.title.required(),
      issuer: certificateFields.issuer.required(),
      issueDate: certificateFields.issueDate.required(),
    }).min(1).custom(validCertificateDates),
  },
  certificateUpdate: {
    params: Joi.object({ id: objectId.required() }),
    body: Joi.object(certificateFields).min(1).custom(validCertificateDates),
  },
  certificateId: { params: Joi.object({ id: objectId.required() }) },
  certificateVisibility: {
    params: Joi.object({ id: objectId.required() }),
    body: Joi.object({ isVisible: Joi.boolean().required() }),
  },
  achievementList: {
    query: Joi.object({
      type: achievementFields.type,
      isVisible: achievementFields.isVisible,
    }),
  },
  achievementAdminList: {
    query: Joi.object({
      type: achievementFields.type,
      isVisible: achievementFields.isVisible,
    }),
  },
  achievementCreate: {
    body: Joi.object({
      ...achievementFields,
      title: achievementFields.title.required(),
      type: achievementFields.type.required(),
      date: achievementFields.date.required(),
    }).min(1),
  },
  achievementUpdate: {
    params: Joi.object({ id: objectId.required() }),
    body: Joi.object(achievementFields).min(1),
  },
  achievementId: { params: Joi.object({ id: objectId.required() }) },
  achievementVisibility: {
    params: Joi.object({ id: objectId.required() }),
    body: Joi.object({ isVisible: Joi.boolean().required() }),
  },
  careerList: {
    query: Joi.object({ type: careerMilestoneFields.type }),
  },
  careerAdminList: {
    query: Joi.object({
      type: careerMilestoneFields.type,
      isVisible: careerMilestoneFields.isVisible,
    }),
  },
  careerCreate: {
    body: Joi.object({
      ...careerMilestoneFields,
      type: careerMilestoneFields.type.required(),
      title: careerMilestoneFields.title.required(),
      date: careerMilestoneFields.date.required(),
    }).min(1).custom(validCareerMilestone),
  },
  careerUpdate: {
    params: Joi.object({ id: objectId.required() }),
    body: Joi.object(careerMilestoneFields).min(1),
  },
  careerId: { params: Joi.object({ id: objectId.required() }) },
  careerVisibility: {
    params: Joi.object({ id: objectId.required() }),
    body: Joi.object({ isVisible: Joi.boolean().required() }),
  },
  experienceList: { query: Joi.object({}) },
  experienceAdminList: {
    query: Joi.object({
      type: experienceFields.type,
      isVisible: experienceFields.isVisible,
    }),
  },
  experienceCreate: {
    body: Joi.object({
      ...experienceFields,
      type: experienceFields.type.required(),
      organization: experienceFields.organization.required(),
      role: experienceFields.role.required(),
      startDate: experienceFields.startDate.required(),
      isCurrent: experienceFields.isCurrent.required(),
    }).min(1).custom(validExperienceDates),
  },
  experienceUpdate: {
    params: Joi.object({ id: objectId.required() }),
    body: Joi.object(experienceFields).min(1).custom(validExperienceDates),
  },
  experienceId: { params: Joi.object({ id: objectId.required() }) },
  experienceVisibility: {
    params: Joi.object({ id: objectId.required() }),
    body: Joi.object({ isVisible: Joi.boolean().required() }),
  },
  resumeCreate: {
    body: Joi.object({
      title: Joi.string().trim().min(1).max(200).required(),
      versionLabel: Joi.string().trim().min(1).max(100).required(),
      file: resumeFile.required(),
      notes: Joi.string().max(2000).allow(''),
      locale: Joi.string().valid('en', 'te', 'hi').default('en'),
      targetRole: Joi.string().trim().max(200).allow(''),
      source: Joi.string().valid('uploaded', 'generated').default('uploaded'),
      parseStatus: Joi.string().valid(
        'not_requested',
        'pending',
        'completed',
        'unsupported',
        'failed',
      ).default('not_requested'),
      parsedText: Joi.forbidden(),
    }),
  },
  resumeId: { params: Joi.object({ id: objectId.required() }) },
  resumeActivate: { params: Joi.object({ id: objectId.required() }) },
  resumeGenerate: {
    query: Joi.object({
      template: Joi.string().valid('modern', 'classic', 'minimal').default('classic'),
    }),
  },
  blogList: {
    query: Joi.object({
      search: Joi.string().trim().max(100),
      category: Joi.string().trim().max(100),
      tag: Joi.string().trim().max(50),
    }),
  },
  blogAdminList: {
    query: Joi.object({
      q: Joi.string().trim().max(100),
      category: Joi.string().trim().max(100),
      status: Joi.string().valid('draft', 'published'),
    }),
  },
  blogSlug: {
    params: Joi.object({
      slug: Joi.string().pattern(/^[a-z0-9]+(?:-[a-z0-9]+)*$/).required(),
    }),
  },
  blogCreate: {
    body: Joi.object({
      ...blogFields,
      title: blogFields.title.required(),
      content: blogFields.content.required(),
      category: blogFields.category.required(),
    }).min(1),
  },
  blogUpdate: {
    params: Joi.object({ id: objectId.required() }),
    body: Joi.object({
      title: blogFields.title,
      excerpt: blogFields.excerpt,
      content: blogFields.content,
      coverImage: blogFields.coverImage,
      category: blogFields.category,
      tags: blogFields.tags,
      publishedAt: blogFields.publishedAt,
    }).min(1),
  },
  blogId: { params: Joi.object({ id: objectId.required() }) },
  blogStatus: {
    params: Joi.object({ id: objectId.required() }),
    body: Joi.object({
      status: Joi.string().valid('draft', 'published').required(),
      publishedAt: Joi.date().iso().allow(null),
    }).min(1),
  },
  upload: {
    body: Joi.object({
      folder: Joi.string().valid(
        'profile',
        'projects',
        'certificates',
        'blogs',
        'resumes',
        'achievements',
      ).required(),
    }),
  },
  assetDelete: {
    body: Joi.object({
      publicId: Joi.string().pattern(/^portfolio\/[A-Za-z0-9_./-]+$/).max(250).required(),
      resourceType: Joi.string().valid('image', 'raw', 'video').required(),
    }),
  },
  skillCreate: { body: skillCreate },
  skillUpdate: {
    params: Joi.object({ id: objectId.required() }),
    body: Joi.object(skillFields).min(1),
  },
  skillId: { params: Joi.object({ id: objectId.required() }) },
  skillVisibility: {
    params: Joi.object({ id: objectId.required() }),
    body: Joi.object({ isVisible: Joi.boolean().required() }),
  },
  workspaceProjectCreate: {
    body: Joi.object({
      ...workspaceProjectFields,
      title: workspaceProjectFields.title.required(),
      category: workspaceProjectFields.category.required(),
      status: workspaceProjectFields.status.required(),
    }).min(1),
  },
  workspaceProjectUpdate: {
    params: Joi.object({ id: objectId.required() }),
    body: Joi.object(workspaceProjectFields).min(1),
  },
  workspaceResumeCreate: {
    body: Joi.object({
      title: Joi.string().trim().min(1).max(200).required(),
      versionLabel: Joi.string().trim().min(1).max(100).required(),
      file: workspaceResumeFile.required(),
      notes: Joi.string().max(2000).allow(''),
      locale: Joi.string().valid('en', 'te', 'hi').default('en'),
      targetRole: Joi.string().trim().max(200).allow(''),
      source: Joi.string().valid('uploaded', 'generated').default('uploaded'),
      parseStatus: Joi.string().valid(
        'not_requested',
        'pending',
        'completed',
        'unsupported',
        'failed',
      ).default('not_requested'),
      parsedText: Joi.forbidden(),
    }),
  },
  workspaceResumeUpdate: {
    params: Joi.object({ id: objectId.required() }),
    body: Joi.object({
      title: Joi.string().trim().min(1).max(200),
      versionLabel: Joi.string().trim().min(1).max(100),
      file: workspaceResumeFile,
      notes: Joi.string().max(2000).allow(''),
      locale: Joi.string().valid('en', 'te', 'hi'),
      targetRole: Joi.string().trim().max(200).allow(''),
      source: Joi.string().valid('uploaded', 'generated'),
      parseStatus: Joi.string().valid(
        'not_requested',
        'pending',
        'completed',
        'unsupported',
        'failed',
      ),
      parsedText: Joi.forbidden(),
    }).min(1),
  },
  reorder: {
    body: Joi.object({
      items: Joi.array().items(Joi.object({
        id: objectId.required(),
        order: Joi.number().integer().min(0).required(),
      })).min(1).required(),
    }),
  },
  profile: {
    body: Joi.object({
      ...profile,
      fullName: profile.fullName.required(),
    }).min(1),
  },
  settings: {
    body: Joi.object(settings).min(1),
  },
  translationLanguage: {
    params: Joi.object({ lang: language.required() }),
  },
  translationPut: {
    params: Joi.object({ lang: language.required() }),
    body: Joi.object({
      entries: Joi.object()
        .pattern(/^(?!(?:__proto__|constructor|prototype)$)[A-Za-z0-9._]+$/, Joi.string().max(500).required())
        .min(1)
        .required(),
    }),
  },
};

const workspaceSchemas = {
  profile: {
    body: schemas.profile.body.append({
      photo: Joi.object({
        ...contentAssetFields,
        resourceType: Joi.string().valid('image').required(),
      }).allow(null),
      about: localizedText,
      professionalInterests: Joi.array().items(Joi.string().trim().min(1).max(200)).max(50),
      careerGoals: Joi.array().items(Joi.string().trim().min(1).max(200)).max(50),
      keyStrengths: Joi.array().items(Joi.string().trim().min(1).max(200)).max(50),
      showEmail: Joi.boolean(),
      aboutVisible: Joi.boolean(),
    }),
  },
  settings: {
    body: schemas.settings.body.append({
      navigation: Joi.array().items(Joi.object({
        key: Joi.string().pattern(/^[a-z][a-z0-9-]*$/).max(50).required(),
        label: Joi.string().trim().min(1).max(100).required(),
        order: Joi.number().integer().min(0).required(),
        isVisible: Joi.boolean().default(true),
      }).required()).max(30),
    }),
  },
  skillCreate: {
    body: schemas.skillCreate.body.append({
      yearsExperience: Joi.number().min(0).max(100).allow(null),
      relatedProjectIds: Joi.array().items(objectId).max(100).default([]),
    }),
  },
  skillUpdate: {
    params: schemas.skillUpdate.params,
    body: schemas.skillUpdate.body.append({
      yearsExperience: Joi.number().min(0).max(100).allow(null),
      relatedProjectIds: Joi.array().items(objectId).max(100),
    }),
  },
  educationCreate: {
    body: schemas.educationCreate.body.append({
      supportingDocuments: Joi.array().items(workspaceSupportingDocument).max(10),
    }),
  },
  educationUpdate: {
    params: schemas.educationUpdate.params,
    body: schemas.educationUpdate.body.append({
      supportingDocuments: Joi.array().items(workspaceSupportingDocument).max(10),
    }),
  },
  experienceCreate: {
    body: schemas.experienceCreate.body.append({
      description: localizedText,
      achievements: Joi.array().items(localizedText).max(50),
    }),
  },
  experienceUpdate: {
    params: schemas.experienceUpdate.params,
    body: schemas.experienceUpdate.body.append({
      description: localizedText,
      achievements: Joi.array().items(localizedText).max(50),
    }),
  },
  achievementCreate: {
    body: schemas.achievementCreate.body.append({
      verificationUrl: Joi.string().uri({ scheme: ['http', 'https'] }).allow(''),
      isFeatured: Joi.boolean(),
      proofDocument: workspaceResumeFile.keys({
        resourceType: Joi.string().valid('raw').required(),
        format: Joi.string().trim().lowercase().valid('pdf').required(),
        isPublic: Joi.boolean().default(false),
      }).allow(null),
    }),
  },
  achievementUpdate: {
    params: schemas.achievementUpdate.params,
    body: schemas.achievementUpdate.body.append({
      verificationUrl: Joi.string().uri({ scheme: ['http', 'https'] }).allow(''),
      isFeatured: Joi.boolean(),
      proofDocument: workspaceResumeFile.keys({
        resourceType: Joi.string().valid('raw').required(),
        format: Joi.string().trim().lowercase().valid('pdf').required(),
        isPublic: Joi.boolean(),
      }).allow(null),
    }),
  },
};

module.exports = { safeHttpUrl, schemas, workspaceSchemas };
