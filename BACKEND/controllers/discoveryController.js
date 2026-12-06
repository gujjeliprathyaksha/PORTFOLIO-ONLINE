const Settings = require('../models/Settings');
const Profile = require('../models/Profile');
const Project = require('../models/Project');
const Skill = require('../models/Skill');
const ContentReport = require('../models/ContentReport');
const ApiError = require('../utils/ApiError');
const { sendSuccess } = require('../utils/response');
const { escapeRegex } = require('../utils/regex');
const { sanitizeText } = require('../utils/sanitizeText');
const notificationService = require('../services/notificationService');
const activityService = require('../services/activityService');

async function discoveryEnabled() {
  const settings = await Settings.findOne({ singletonKey: 'site' });
  return settings?.publishing?.discoveryEnabled !== false;
}

async function search(req, res) {
  if (!await discoveryEnabled()) {
    throw new ApiError(404, 'NOT_FOUND', 'Discovery is unavailable');
  }

  const page = req.query.page || 1;
  const limit = req.query.limit || 10;
  const skill = req.query.skill ? sanitizeText(req.query.skill, 100) : '';
  const q = req.query.q ? sanitizeText(req.query.q, 100) : '';
  const matcher = q ? new RegExp(escapeRegex(q), 'i') : null;

  const profile = await Profile.findOne({
    singletonKey: 'profile',
    $or: [
      { isDiscoverable: true },
      { isDiscoverable: { $exists: false } },
    ],
  }).select('fullName headline introduction location isFeatured photo languagesKnown');

  const projectFilter = {
    isVisible: true,
    $or: [
      { publicationStatus: 'published' },
      { publicationStatus: { $exists: false } },
    ],
  };
  if (q) {
    projectFilter.$and = [{
      $or: [
        { 'title.en': matcher },
        { category: matcher },
        { techStack: matcher },
      ],
    }];
  }
  if (skill) projectFilter.techStack = skill;

  const skillFilter = { isVisible: true };
  if (q) {
    skillFilter.$or = [
      { name: matcher },
      { category: matcher },
    ];
  }
  if (skill) skillFilter.name = skill;

  const [projects, skills, projectTotal, skillTotal] = await Promise.all([
    Project.find(projectFilter)
      .select('title slug shortDescription category techStack isFeatured order')
      .sort({ isFeatured: -1, order: 1, createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit),
    Skill.find(skillFilter)
      .select('name category level levelLabel status order')
      .sort({ order: 1, name: 1 })
      .skip((page - 1) * limit)
      .limit(limit),
    Project.countDocuments(projectFilter),
    Skill.countDocuments(skillFilter),
  ]);

  return sendSuccess(res, {
    profile: profile ? {
      name: profile.fullName,
      headline: profile.headline,
      introduction: profile.introduction,
      location: profile.location,
      isFeatured: profile.isFeatured,
      photoUrl: profile.photo?.url || '',
      languagesKnown: profile.languagesKnown || [],
    } : null,
    projects,
    skills,
    pagination: {
      page,
      limit,
      projects: projectTotal,
      skills: skillTotal,
    },
  });
}

async function submitReport(req, res) {
  const report = await ContentReport.create({
    workspaceId: 'single-owner',
    targetType: req.body.targetType,
    targetSlug: req.body.targetSlug || '',
    targetId: req.body.targetId || null,
    reason: req.body.reason,
    details: sanitizeText(req.body.details || '', 2000),
  });
  await notificationService.create({
    type: 'content_report',
    title: `Content report: ${report.targetType}`,
    body: report.reason,
    link: '/admin/notifications',
    entityId: report._id,
  });
  return sendSuccess(res, { reported: true }, 201);
}

async function listReports(req, res) {
  const { status, page, limit } = req.query;
  const filter = { workspaceId: 'single-owner' };
  if (status) filter.status = status;
  const [items, total] = await Promise.all([
    ContentReport.find(filter)
      .sort({ createdAt: -1, _id: -1 })
      .skip((page - 1) * limit)
      .limit(limit),
    ContentReport.countDocuments(filter),
  ]);
  return sendSuccess(res, {
    items,
    pagination: { page, limit, total, pages: Math.ceil(total / limit) },
  });
}

async function updateReport(req, res) {
  const report = await ContentReport.findOneAndUpdate(
    { _id: req.params.id, workspaceId: 'single-owner' },
    { $set: { status: req.body.status } },
    { new: true, runValidators: true },
  );
  if (!report) throw new ApiError(404, 'NOT_FOUND', 'Report not found');
  await activityService.log({
    actor: req.admin._id,
    action: 'content_report_status_changed',
    entityType: 'content_report',
    entityId: report._id,
    meta: { status: report.status },
    req,
  });
  return sendSuccess(res, { report });
}

module.exports = {
  listReports,
  search,
  submitReport,
  updateReport,
};
