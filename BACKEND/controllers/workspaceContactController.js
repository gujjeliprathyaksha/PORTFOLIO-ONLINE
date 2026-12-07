const WorkspaceContactMessage = require('../models/workspaceScopedModels')
  .WorkspaceContactMessage;
const ApiError = require('../utils/ApiError');
const { sendSuccess } = require('../utils/response');
const { sanitizeText } = require('../utils/sanitizeText');
const emailService = require('../services/emailService');
const workspaceAssetService = require('../services/workspaceAssetService');
const workspacePortfolioController = require('./workspacePortfolioController');

function scopeFor(req) {
  return workspaceAssetService.getScope(req);
}

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function serializeMessage(message) {
  const data = message.toObject({ versionKey: false });
  delete data.workspaceId;
  delete data.ownerUserId;
  return data;
}

async function submit(req, res) {
  const workspace = await workspacePortfolioController.findPublishedWorkspace(req.params.slug);
  if (!workspace || !await workspacePortfolioController.isPortfolioDiscoverable(workspace)) {
    throw new ApiError(404, 'NOT_FOUND', 'Portfolio not found');
  }

  const data = {
    name: sanitizeText(req.body.name, 80).replace(/\s+/g, ' ').trim(),
    email: req.body.email.toLowerCase(),
    subject: sanitizeText(req.body.subject, 120).replace(/\s+/g, ' ').trim(),
    message: sanitizeText(req.body.message, 2000).trim(),
    company: sanitizeText(req.body.company || '', 200).replace(/\s+/g, ' ').trim(),
    workspaceId: workspace._id,
    ownerUserId: workspace._id,
  };
  if (data.name.length < 2 || data.subject.length < 3 || data.message.length < 10) {
    throw new ApiError(400, 'VALIDATION_ERROR', 'Contact fields must contain enough plain text');
  }

  await WorkspaceContactMessage.create(data);
  return sendSuccess(res, { message: 'Message sent successfully' }, 201);
}

async function list(req, res) {
  const { page, limit, status, search } = req.query;
  const filter = { ...scopeFor(req) };
  if (status) filter.status = status;
  if (search) {
    const matcher = new RegExp(escapeRegex(search), 'i');
    filter.$or = ['name', 'email', 'subject', 'message', 'company']
      .map((field) => ({ [field]: matcher }));
  }
  const [items, total] = await Promise.all([
    WorkspaceContactMessage.find(filter)
      .sort({ createdAt: -1, _id: -1 })
      .skip((page - 1) * limit)
      .limit(limit),
    WorkspaceContactMessage.countDocuments(filter),
  ]);
  return sendSuccess(res, {
    items: items.map(serializeMessage),
    pagination: { page, limit, total, pages: Math.ceil(total / limit) },
  });
}

async function get(req, res) {
  const message = await WorkspaceContactMessage.findOne({
    _id: req.params.id,
    ...scopeFor(req),
  });
  if (!message) throw new ApiError(404, 'NOT_FOUND', 'Contact submission not found');
  return sendSuccess(res, serializeMessage(message));
}

async function updateStatus(req, res) {
  const message = await WorkspaceContactMessage.findOne({
    _id: req.params.id,
    ...scopeFor(req),
  });
  if (!message) throw new ApiError(404, 'NOT_FOUND', 'Contact submission not found');
  message.status = req.body.status;
  await message.save();
  return sendSuccess(res, serializeMessage(message));
}

async function reply(req, res) {
  const message = await WorkspaceContactMessage.findOne({
    _id: req.params.id,
    ...scopeFor(req),
  });
  if (!message) throw new ApiError(404, 'NOT_FOUND', 'Contact submission not found');
  if (!emailService.isConfigured()) {
    throw new ApiError(503, 'EMAIL_NOT_CONFIGURED', 'Email delivery is not configured');
  }

  const body = sanitizeText(req.body.body, 5000).trim();
  if (!body) throw new ApiError(400, 'VALIDATION_ERROR', 'Reply must contain plain text');
  try {
    await emailService.send({
      to: message.email,
      subject: `Re: ${message.subject.replace(/[\r\n]+/g, ' ')}`,
      text: body,
    });
  } catch (error) {
    const reason = error && (error.code || error.name);
    console.error(`Workspace contact reply failed: ${reason || 'unknown error'}`);
    throw new ApiError(502, 'EMAIL_FAILED', 'The reply could not be delivered');
  }

  message.replies.push({ body, sentBy: req.admin._id, sentAt: new Date() });
  message.status = 'replied';
  await message.save();
  return sendSuccess(res, serializeMessage(message));
}

async function remove(req, res) {
  const message = await WorkspaceContactMessage.findOneAndDelete({
    _id: req.params.id,
    ...scopeFor(req),
  });
  if (!message) throw new ApiError(404, 'NOT_FOUND', 'Contact submission not found');
  return sendSuccess(res, { id: message.id, deleted: true });
}

module.exports = { get, list, remove, reply, submit, updateStatus };
