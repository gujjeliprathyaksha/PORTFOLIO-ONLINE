const Joi = require('joi');

const objectId = Joi.string().pattern(/^[a-f\d]{24}$/i);
const pagination = {
  page: Joi.number().integer().min(1).default(1),
  limit: Joi.number().integer().min(1).max(100).default(20),
};

const schemas = {
  contact: {
    body: Joi.object({
      type: Joi.string().valid('contact', 'recruiter', 'collaboration').required(),
      name: Joi.string().trim().min(2).max(80).required(),
      email: Joi.string().trim().lowercase().email().max(254).required(),
      subject: Joi.string().trim().min(3).max(120).required(),
      message: Joi.string().trim().min(10).max(2000).required(),
      company: Joi.string().trim().max(200).allow(''),
      website: Joi.string().max(500).allow(''),
    }),
  },
  messageList: {
    query: Joi.object({
      ...pagination,
      type: Joi.string().valid('contact', 'recruiter', 'collaboration'),
      status: Joi.string().valid('new', 'read', 'replied', 'archived'),
      search: Joi.string().trim().max(100),
    }),
  },
  messageId: {
    params: Joi.object({ id: objectId.required() }),
  },
  messageStatus: {
    params: Joi.object({ id: objectId.required() }),
    body: Joi.object({
      status: Joi.string().valid('new', 'read', 'replied', 'archived').required(),
    }),
  },
  messageReply: {
    params: Joi.object({ id: objectId.required() }),
    body: Joi.object({
      body: Joi.string().trim().min(1).max(5000).required(),
    }),
  },
  notificationList: {
    query: Joi.object({
      ...pagination,
      isRead: Joi.boolean(),
    }),
  },
  notificationId: {
    params: Joi.object({ id: objectId.required() }),
  },
};

module.exports = { schemas };
