const { JobApplication, validStatusTransitions } = require('../models/JobApplication');
const Resume = require('../models/Resume');
const ApiError = require('../utils/ApiError');
const { sendSuccess } = require('../utils/response');
const activityService = require('../services/activityService');

function escapeCsv(value) {
  let text = value === null || value === undefined ? '' : String(value);
  if (/^[=+\-@]/.test(text) || /^\t|^\r/.test(text)) {
    text = `'${text}`;
  }
  return `"${text.replace(/"/g, '""')}"`;
}

function validateTimezone(timezone) {
  if (!timezone) return;
  try {
    new Intl.DateTimeFormat('en-US', { timeZone: timezone });
  } catch (_error) {
    throw new ApiError(400, 'VALIDATION_ERROR', 'Timezone must be a valid IANA timezone');
  }
}

async function list(req, res) {
  const { status, page, limit } = req.query;
  const filter = {};
  if (status) filter.status = status;
  const [items, total] = await Promise.all([
    JobApplication.find(filter)
      .select('-jobDescription')
      .sort({ updatedAt: -1, _id: -1 })
      .skip((page - 1) * limit)
      .limit(limit),
    JobApplication.countDocuments(filter),
  ]);
  return sendSuccess(res, {
    items,
    pagination: { page, limit, total, pages: Math.ceil(total / limit) },
  });
}

async function get(req, res) {
  const item = await JobApplication.findById(req.params.id);
  if (!item) throw new ApiError(404, 'NOT_FOUND', 'Job application not found');
  return sendSuccess(res, { item });
}

async function create(req, res) {
  validateTimezone(req.body.timezone);
  if (req.body.resumeVersion) {
    const resume = await Resume.findById(req.body.resumeVersion);
    if (!resume) throw new ApiError(404, 'NOT_FOUND', 'Resume version not found');
  }
  const item = await JobApplication.create({
    ...req.body,
    lastStatusAt: new Date(),
  });
  await activityService.log({
    actor: req.admin._id,
    action: 'job_application_created',
    entityType: 'JobApplication',
    entityId: item._id,
    req,
  });
  return sendSuccess(res, { item }, 201);
}

async function update(req, res) {
  const item = await JobApplication.findById(req.params.id);
  if (!item) throw new ApiError(404, 'NOT_FOUND', 'Job application not found');
  validateTimezone(req.body.timezone || item.timezone);
  if (req.body.resumeVersion) {
    const resume = await Resume.findById(req.body.resumeVersion);
    if (!resume) throw new ApiError(404, 'NOT_FOUND', 'Resume version not found');
  }
  item.set(req.body);
  await item.save();
  await activityService.log({
    actor: req.admin._id,
    action: 'job_application_updated',
    entityType: 'JobApplication',
    entityId: item._id,
    req,
  });
  return sendSuccess(res, { item });
}

async function transition(req, res) {
  const item = await JobApplication.findById(req.params.id);
  if (!item) throw new ApiError(404, 'NOT_FOUND', 'Job application not found');
  const allowed = validStatusTransitions[item.status] || [];
  if (!allowed.includes(req.body.status)) {
    throw new ApiError(
      409,
      'INVALID_STATUS_TRANSITION',
      `Cannot transition from ${item.status} to ${req.body.status}`,
    );
  }
  validateTimezone(req.body.timezone || item.timezone);
  item.status = req.body.status;
  item.lastStatusAt = new Date();
  if (req.body.interviewAt !== undefined) item.interviewAt = req.body.interviewAt;
  if (req.body.timezone !== undefined) item.timezone = req.body.timezone;
  if (req.body.notes !== undefined) item.notes = req.body.notes;
  await item.save();
  await activityService.log({
    actor: req.admin._id,
    action: 'job_application_status_changed',
    entityType: 'JobApplication',
    entityId: item._id,
    meta: { status: item.status },
    req,
  });
  return sendSuccess(res, { item });
}

async function remove(req, res) {
  const item = await JobApplication.findById(req.params.id);
  if (!item) throw new ApiError(404, 'NOT_FOUND', 'Job application not found');
  await item.deleteOne();
  await activityService.log({
    actor: req.admin._id,
    action: 'job_application_deleted',
    entityType: 'JobApplication',
    entityId: item._id,
    req,
  });
  return sendSuccess(res, { id: item.id });
}

async function exportCsv(_req, res) {
  const items = await JobApplication.find({})
    .sort({ updatedAt: -1, _id: -1 });
  const headers = ['company', 'role', 'location', 'status', 'appliedAt', 'interviewAt', 'timezone', 'notes'];
  const rows = items.map((item) => [
    item.company,
    item.role,
    item.location,
    item.status,
    item.appliedAt ? item.appliedAt.toISOString() : '',
    item.interviewAt ? item.interviewAt.toISOString() : '',
    item.timezone,
    item.notes,
  ].map(escapeCsv).join(','));
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', 'attachment; filename=job-applications.csv');
  return res.send([headers.map(escapeCsv).join(','), ...rows].join('\r\n'));
}

module.exports = {
  create,
  exportCsv,
  get,
  list,
  remove,
  transition,
  update,
};
