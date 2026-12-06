const env = require('../config/env');
const Message = require('../models/Message');
const Settings = require('../models/Settings');
const ApiError = require('../utils/ApiError');
const { escapeRegex } = require('../utils/regex');
const { sanitizeText } = require('../utils/sanitizeText');
const { sendSuccess } = require('../utils/response');
const emailService = require('../services/emailService');
const notificationService = require('../services/notificationService');
const { ADMIN_ROOM, getIO } = require('../sockets');
const analyticsService = require('../services/analyticsService');

function logEmailFailure(context, error) {
  const reason = error && (error.code || error.name);
  console.error(`${context}: ${reason || 'unknown error'}`);
}

function normalizeContact(body) {
  const subject = sanitizeText(body.subject, 120).replace(/\s+/g, ' ').trim();
  const name = sanitizeText(body.name, 80).replace(/\s+/g, ' ').trim();
  const message = sanitizeText(body.message, 2000).trim();
  const company = sanitizeText(body.company || '', 200).replace(/\s+/g, ' ').trim();

  if (name.length < 2 || subject.length < 3 || message.length < 10) {
    throw new ApiError(400, 'VALIDATION_ERROR', 'Contact fields must contain enough plain text');
  }

  return {
    type: body.type,
    name,
    email: body.email.toLowerCase(),
    subject,
    message,
    company,
  };
}

function skipHoneypot(req, res, next) {
  if (typeof req.body.website === 'string' && req.body.website.trim()) {
    return sendSuccess(res, { message: 'Message sent successfully' }, 201);
  }
  return next();
}

async function submitContact(req, res) {
  const contact = normalizeContact(req.body);
  const savedMessage = await Message.create({ ...contact, status: 'new' });
  const title = `${contact.type} enquiry from ${contact.name}`;
  await notificationService.create({
    type: contact.type,
    title,
    body: contact.subject,
    link: `/admin/messages/${savedMessage.id}`,
    entityId: savedMessage._id,
  });
  await analyticsService.trackEvent({
    type: 'contact_submit',
    target: contact.type,
    req,
  });
  const io = getIO();
  if (io) {
    io.to(ADMIN_ROOM).emit('message:new', {
      id: savedMessage.id,
      type: savedMessage.type,
      name: savedMessage.name,
      subject: savedMessage.subject,
      createdAt: savedMessage.createdAt,
    });
  }

  let recipient = env.adminNotifyEmail;
  try {
    const settings = await Settings.findOne({ singletonKey: 'site' })
      .select('contact.notificationEmail');
    recipient = settings?.contact?.notificationEmail || recipient;
  } catch (error) {
    logEmailFailure('Could not read contact notification settings', error);
  }

  if (!recipient) {
    console.warn('Contact notification email skipped: no recipient is configured');
  } else {
    try {
      await emailService.send({
        to: recipient,
        subject: `New ${contact.type} enquiry: ${contact.subject}`,
        text: [
          `Type: ${contact.type}`,
          `Name: ${contact.name}`,
          `Email: ${contact.email}`,
          contact.company ? `Company: ${contact.company}` : null,
          `Subject: ${contact.subject}`,
          '',
          contact.message,
        ].filter((line) => line !== null).join('\n'),
      });
    } catch (error) {
      logEmailFailure('Contact notification email failed', error);
    }
  }

  return sendSuccess(res, { message: 'Message sent successfully' }, 201);
}

async function listMessages(req, res) {
  const { page, limit, type, status, search } = req.query;
  const filter = {};
  if (type) filter.type = type;
  if (status) filter.status = status;
  if (search) {
    const matcher = new RegExp(escapeRegex(search), 'i');
    filter.$or = ['name', 'email', 'subject', 'message', 'company']
      .map((field) => ({ [field]: matcher }));
  }

  const [items, total] = await Promise.all([
    Message.find(filter)
      .sort({ createdAt: -1, _id: -1 })
      .skip((page - 1) * limit)
      .limit(limit),
    Message.countDocuments(filter),
  ]);
  return sendSuccess(res, {
    items,
    pagination: { page, limit, total, pages: Math.ceil(total / limit) },
  });
}

async function getMessage(req, res) {
  const message = await Message.findById(req.params.id);
  if (!message) {
    throw new ApiError(404, 'NOT_FOUND', 'Message not found');
  }
  return sendSuccess(res, message);
}

async function updateMessageStatus(req, res) {
  const message = await Message.findById(req.params.id);
  if (!message) {
    throw new ApiError(404, 'NOT_FOUND', 'Message not found');
  }

  message.status = req.body.status;
  await message.save();
  return sendSuccess(res, message);
}

async function replyToMessage(req, res) {
  const message = await Message.findById(req.params.id);
  if (!message) {
    throw new ApiError(404, 'NOT_FOUND', 'Message not found');
  }
  if (!emailService.isConfigured()) {
    throw new ApiError(503, 'EMAIL_NOT_CONFIGURED', 'Email delivery is not configured');
  }

  const body = sanitizeText(req.body.body, 5000).trim();
  if (!body) {
    throw new ApiError(400, 'VALIDATION_ERROR', 'Reply must contain plain text');
  }

  try {
    await emailService.send({
      to: message.email,
      subject: `Re: ${message.subject.replace(/[\r\n]+/g, ' ')}`,
      text: body,
    });
  } catch (error) {
    logEmailFailure('Message reply email failed', error);
    throw new ApiError(502, 'EMAIL_FAILED', 'The reply could not be delivered');
  }

  message.replies.push({ body, sentBy: req.admin._id, sentAt: new Date() });
  message.status = 'replied';
  await message.save();
  return sendSuccess(res, message);
}

module.exports = {
  getMessage,
  listMessages,
  replyToMessage,
  skipHoneypot,
  submitContact,
  updateMessageStatus,
};
