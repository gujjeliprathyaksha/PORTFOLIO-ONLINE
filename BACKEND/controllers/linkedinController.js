const Profile = require('../models/Profile');
const Experience = require('../models/Experience');
const Education = require('../models/Education');
const Skill = require('../models/Skill');
const ApiError = require('../utils/ApiError');
const { sendSuccess } = require('../utils/response');
const { sanitizeText, sanitizeLocalizedText } = require('../utils/sanitizeText');
const activityService = require('../services/activityService');

function validateLinkedInPayload(payload) {
  for (const experience of payload.experience || []) {
    if (experience.isCurrent && experience.endDate) {
      throw new ApiError(400, 'VALIDATION_ERROR', 'Current LinkedIn experience cannot have an end date');
    }
    if (!experience.isCurrent && !experience.endDate) {
      throw new ApiError(400, 'VALIDATION_ERROR', 'Past LinkedIn experience must have an end date');
    }
    if (experience.endDate && new Date(experience.endDate) < new Date(experience.startDate)) {
      throw new ApiError(400, 'VALIDATION_ERROR', 'Experience end date cannot precede start date');
    }
  }
  for (const education of payload.education || []) {
    if (education.endYear !== null && education.endYear !== undefined
      && education.endYear < education.startYear) {
      throw new ApiError(400, 'VALIDATION_ERROR', 'Education end year cannot precede start year');
    }
  }
}

function sanitizedPreview(payload) {
  validateLinkedInPayload(payload);
  return {
    source: 'manual',
    reviewed: false,
    linkedinUrl: payload.linkedinUrl,
    profile: payload.profile ? {
      headline: sanitizeText(payload.profile.headline || '', 500),
      summary: sanitizeText(payload.profile.summary || '', 5000),
      location: sanitizeText(payload.profile.location || '', 200),
    } : null,
    experience: (payload.experience || []).map((item) => ({
      type: item.type,
      organization: sanitizeText(item.organization, 200),
      role: sanitizeLocalizedText({ en: item.role }, 500),
      location: sanitizeText(item.location || '', 200),
      startDate: item.startDate,
      endDate: item.endDate || null,
      isCurrent: Boolean(item.isCurrent),
      responsibilities: (item.responsibilities || []).map((value) => (
        sanitizeLocalizedText({ en: value }, 500)
      )),
      technologies: (item.technologies || []).map((value) => sanitizeText(value, 100)),
      isVisible: false,
    })),
    education: (payload.education || []).map((item) => ({
      level: item.level,
      institution: sanitizeText(item.institution, 200),
      boardOrUniversity: sanitizeText(item.boardOrUniversity || '', 200),
      course: item.course ? sanitizeLocalizedText({ en: item.course }, 500) : undefined,
      department: sanitizeText(item.department || '', 200),
      startYear: item.startYear,
      endYear: item.endYear === undefined ? null : item.endYear,
      grade: sanitizeText(item.grade || '', 100),
      gradeType: item.gradeType,
      isVisible: false,
    })),
    skills: (payload.skills || []).map((item) => ({
      name: sanitizeText(item.name, 100),
      category: item.category,
      level: item.level,
      levelLabel: item.levelLabel,
      status: item.status,
      isVisible: false,
    })),
  };
}

async function previewManualImport(req, res) {
  return sendSuccess(res, { preview: sanitizedPreview(req.body) });
}

async function importManualData(req, res) {
  const preview = sanitizedPreview(req.body);
  preview.reviewed = true;

  const profile = await Profile.findOne({ singletonKey: 'profile' });
  if (profile) {
    if (preview.profile) {
      if (preview.profile.headline) {
        profile.headline = { en: preview.profile.headline };
      }
      if (preview.profile.summary) {
        profile.summary = { en: preview.profile.summary };
      }
      if (preview.profile.location) {
        profile.location = preview.profile.location;
      }
    }
    const socialLinks = Array.isArray(profile.socialLinks) ? [...profile.socialLinks] : [];
    if (!socialLinks.some((link) => link.platform === 'linkedin')) {
      socialLinks.push({
        platform: 'linkedin',
        url: req.body.linkedinUrl,
        label: 'LinkedIn',
      });
    }
    profile.socialLinks = socialLinks;
    await profile.save();
  }

  const [experiences, education, skills] = await Promise.all([
    preview.experience.length
      ? Experience.insertMany(preview.experience)
      : Promise.resolve([]),
    preview.education.length
      ? Education.insertMany(preview.education)
      : Promise.resolve([]),
    preview.skills.length
      ? Skill.insertMany(preview.skills)
      : Promise.resolve([]),
  ]);

  await activityService.log({
    actor: req.admin._id,
    action: 'linkedin_manual_import',
    entityType: 'linkedin_import',
    meta: {
      source: 'manual',
      reviewedAt: req.body.reviewedAt,
      experienceCount: experiences.length,
      educationCount: education.length,
      skillCount: skills.length,
    },
    req,
  });

  return sendSuccess(res, {
    imported: {
      profileUpdated: Boolean(profile),
      experience: experiences.map((item) => item.id),
      education: education.map((item) => item.id),
      skills: skills.map((item) => item.id),
    },
  }, 201);
}

module.exports = { importManualData, previewManualImport, sanitizedPreview };
