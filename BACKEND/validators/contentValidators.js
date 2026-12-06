const Joi = require('joi');
const { language, objectId } = require('./common');

const projectText = Joi.object({
  en: Joi.string().max(5000),
  te: Joi.string().max(5000),
  hi: Joi.string().max(5000),
}).min(1);

const projectAsset = Joi.object({
  url: Joi.string().uri({ scheme: ['http', 'https'] }).required(),
  publicId: Joi.string().pattern(/^[A-Za-z0-9_./-]+$/).max(250).required(),
  resourceType: Joi.string().valid('image', 'raw').required(),
  format: Joi.string().max(30).required(),
  bytes: Joi.number().integer().min(0).required(),
  alt: Joi.string().max(300).allow(''),
  width: Joi.number().integer().min(0),
  height: Joi.number().integer().min(0),
});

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
  screenshots: Joi.array().items(projectAsset).max(8),
  architectureImage: projectAsset.allow(null),
  githubUrl: Joi.string().uri({ scheme: ['http', 'https'] }).allow(''),
  liveUrl: Joi.string().uri({ scheme: ['http', 'https'] }).allow(''),
  status: Joi.string().valid('completed', 'in-progress'),
  startDate: Joi.date().iso().allow(null),
  endDate: Joi.date().iso().allow(null),
  isFeatured: Joi.boolean(),
  isVisible: Joi.boolean(),
  order: Joi.number().integer().min(0),
};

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
};

const settings = {
  siteTitle: localizedText,
  defaultLanguage: language,
  enabledLanguages: Joi.array().items(language).min(1).unique(),
  theme: Joi.object({
    defaultMode: Joi.string().valid('dark', 'light'),
    accentColor: Joi.string().pattern(/^#(?:[0-9A-Fa-f]{3}|[0-9A-Fa-f]{6})$/),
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

const schemas = {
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

module.exports = { schemas };
