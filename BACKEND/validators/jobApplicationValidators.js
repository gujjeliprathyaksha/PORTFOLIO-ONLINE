const Joi = require('joi');
const { objectId } = require('./common');

const status = Joi.string().valid(
  'saved',
  'applied',
  'interview',
  'offer',
  'rejected',
  'withdrawn',
  'accepted',
  'declined',
  'discarded',
);

const applicationFields = {
  company: Joi.string().trim().min(1).max(200),
  role: Joi.string().trim().min(1).max(200),
  location: Joi.string().trim().max(200).allow(''),
  jobUrl: Joi.string().uri({ scheme: ['http', 'https'] }).allow(''),
  jobDescription: Joi.string().trim().max(20000).allow(''),
  status,
  appliedAt: Joi.date().iso().allow(null),
  interviewAt: Joi.date().iso().allow(null),
  timezone: Joi.string().trim().pattern(/^[A-Za-z0-9_+\-/]{1,100}$/).default('UTC'),
  notes: Joi.string().trim().max(10000).allow(''),
  salaryRange: Joi.string().trim().max(200).allow(''),
  resumeVersion: objectId.allow(null),
};

const schemas = {
  list: {
    query: Joi.object({
      status,
      page: Joi.number().integer().min(1).default(1),
      limit: Joi.number().integer().min(1).max(100).default(20),
    }),
  },
  create: {
    body: Joi.object({
      ...applicationFields,
      company: applicationFields.company.required(),
      role: applicationFields.role.required(),
      status: applicationFields.status.default('saved'),
    }).min(1),
  },
  update: {
    params: Joi.object({ id: objectId.required() }),
    body: Joi.object(applicationFields).min(1),
  },
  id: {
    params: Joi.object({ id: objectId.required() }),
  },
  transition: {
    params: Joi.object({ id: objectId.required() }),
    body: Joi.object({
      status: status.required(),
      interviewAt: Joi.date().iso().allow(null),
      timezone: applicationFields.timezone,
      notes: applicationFields.notes,
    }).min(1),
  },
};

module.exports = { schemas };
