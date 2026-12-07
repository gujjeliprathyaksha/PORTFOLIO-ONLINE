const Profile = require('../models/Profile');
const Skill = require('../models/Skill');
const Project = require('../models/Project');
const Education = require('../models/Education');
const Experience = require('../models/Experience');
const Certificate = require('../models/Certificate');
const Achievement = require('../models/Achievement');
const CareerMilestone = require('../models/CareerMilestone');
const AIKnowledge = require('../models/AIKnowledge');
const { sanitizeText } = require('../utils/sanitizeText');
const cacheService = require('./cacheService');
const {
  discoverableProfileFilter,
  publishedProjectFilter,
} = require('../utils/publicContentFilters');

const CACHE_DURATION_MS = 5 * 60 * 1000;
const CACHE_KEY_PREFIX = 'ai:portfolio-context';
const CACHE_KEY = `${CACHE_KEY_PREFIX}:v2`;
let contextPromise = null;

function plainValue(value) {
  if (value === null || value === undefined || value === '') return '';
  if (value instanceof Date) return value.toISOString();
  if (Array.isArray(value)) {
    return value.map(plainValue).filter(Boolean).join('; ');
  }
  if (typeof value === 'object') {
    return Object.entries(value)
      .filter(([key]) => key !== '_id' && key !== '__v')
      .map(([key, item]) => {
        const text = plainValue(item);
        return text ? `${key}: ${text}` : '';
      })
      .filter(Boolean)
      .join(' | ');
  }

  return sanitizeText(String(value)).replace(/\s+/g, ' ').trim();
}

function renderSection(title, records, fields) {
  if (!records.length) return '';

  const entries = records.map((record) => fields
    .map(([label, key]) => {
      const value = plainValue(record[key]);
      return value ? `${label}: ${value}` : '';
    })
    .filter(Boolean)
    .join('\n'))
    .filter(Boolean);

  return entries.length
    ? `=== ${title} ===\n${entries.map((entry) => `- ${entry}`).join('\n')}`
    : '';
}

async function loadPortfolioContext() {
  const [
    profile,
    skills,
    projects,
    education,
    experience,
    certificates,
    achievements,
    career,
    knowledge,
  ] = await Promise.all([
    Profile.findOne(discoverableProfileFilter())
      .select(
        'fullName headline introduction careerObjective summary location languagesKnown email socialLinks',
      )
      .lean(),
    Skill.find({ isVisible: true })
      .select('name category level levelLabel status order')
      .sort({ order: 1, _id: 1 })
      .lean(),
    Project.find(publishedProjectFilter())
      .select('title slug shortDescription category techStack status isFeatured startDate endDate order')
      .sort({ order: 1, _id: 1 })
      .lean(),
    Education.find({ isVisible: true })
      .select('level institution boardOrUniversity course department startYear endYear grade achievements description order')
      .sort({ order: 1, startYear: -1 })
      .lean(),
    Experience.find({ isVisible: true })
      .select('type organization role location startDate endDate isCurrent responsibilities technologies order')
      .sort({ isCurrent: -1, startDate: -1 })
      .lean(),
    Certificate.find({ isVisible: true })
      .select('title issuer issueDate expiryDate credentialId verificationUrl category order')
      .sort({ order: 1, _id: 1 })
      .lean(),
    Achievement.find({ isVisible: true })
      .select('title type date organization description order')
      .sort({ date: -1 })
      .lean(),
    CareerMilestone.find({ isVisible: true })
      .select('type title description progress date targetDate order')
      .sort({ order: 1, date: -1 })
      .lean(),
    AIKnowledge.find({ isVisible: true })
      .select('title content order')
      .sort({ order: 1, _id: 1 })
      .lean(),
  ]);

  const sections = [
    renderSection('Profile', profile ? [profile] : [], [
      ['Name', 'fullName'],
      ['Headline', 'headline'],
      ['Introduction', 'introduction'],
      ['Career objective', 'careerObjective'],
      ['Summary', 'summary'],
      ['Location', 'location'],
      ['Languages', 'languagesKnown'],
      ['Email', 'email'],
      ['Social links', 'socialLinks'],
    ]),
    renderSection('Skills', skills, [
      ['Name', 'name'],
      ['Category', 'category'],
      ['Level', 'levelLabel'],
      ['Proficiency', 'level'],
      ['Status', 'status'],
    ]),
    renderSection('Project summaries', projects, [
      ['Title', 'title'],
      ['Slug', 'slug'],
      ['Summary', 'shortDescription'],
      ['Category', 'category'],
      ['Technologies', 'techStack'],
      ['Status', 'status'],
      ['Featured', 'isFeatured'],
      ['Start date', 'startDate'],
      ['End date', 'endDate'],
    ]),
    renderSection('Education', education, [
      ['Level', 'level'],
      ['Institution', 'institution'],
      ['Board or university', 'boardOrUniversity'],
      ['Course', 'course'],
      ['Department', 'department'],
      ['Start year', 'startYear'],
      ['End year', 'endYear'],
      ['Grade', 'grade'],
      ['Achievements', 'achievements'],
      ['Description', 'description'],
    ]),
    renderSection('Experience', experience, [
      ['Type', 'type'],
      ['Organization', 'organization'],
      ['Role', 'role'],
      ['Location', 'location'],
      ['Start date', 'startDate'],
      ['End date', 'endDate'],
      ['Current', 'isCurrent'],
      ['Responsibilities', 'responsibilities'],
      ['Technologies', 'technologies'],
    ]),
    renderSection('Certificates', certificates, [
      ['Title', 'title'],
      ['Issuer', 'issuer'],
      ['Issue date', 'issueDate'],
      ['Expiry date', 'expiryDate'],
      ['Credential ID', 'credentialId'],
      ['Verification URL', 'verificationUrl'],
      ['Category', 'category'],
    ]),
    renderSection('Achievements', achievements, [
      ['Title', 'title'],
      ['Type', 'type'],
      ['Date', 'date'],
      ['Organization', 'organization'],
      ['Description', 'description'],
    ]),
    renderSection('Career journey', career, [
      ['Type', 'type'],
      ['Title', 'title'],
      ['Description', 'description'],
      ['Progress', 'progress'],
      ['Date', 'date'],
      ['Target date', 'targetDate'],
    ]),
    renderSection('Additional portfolio knowledge', knowledge, [
      ['Topic', 'title'],
      ['Details', 'content'],
    ]),
  ].filter(Boolean);

  return sections.join('\n\n') || 'No portfolio data is currently available.';
}

async function getPortfolioContext() {
  const cached = await cacheService.get(CACHE_KEY);
  if (cached) return cached;
  if (contextPromise) return contextPromise;

  contextPromise = loadPortfolioContext()
    .then(async (context) => {
      await cacheService.set(CACHE_KEY, context, CACHE_DURATION_MS / 1000);
      return context;
    })
    .finally(() => {
      contextPromise = null;
    });

  return contextPromise;
}

function clearCache() {
  contextPromise = null;
  return cacheService.del(CACHE_KEY_PREFIX);
}

module.exports = {
  CACHE_DURATION_MS,
  clearCache,
  getPortfolioContext,
};
