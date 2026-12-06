const Joi = require('joi');
const { objectId } = require('./common');

const isoDate = Joi.string()
  .pattern(/^\d{4}-\d{2}-\d{2}(?:T\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?(?:Z|[+-]\d{2}:\d{2}))?$/)
  .custom((value, helpers) => {
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return helpers.error('date.format');
    if (/^\d{4}-\d{2}-\d{2}$/.test(value)
      && date.toISOString().slice(0, 10) !== value) {
      return helpers.error('date.format');
    }
    return value;
  });

const schemas = {
  contentVersionList: {
    query: Joi.object({
      model: Joi.string().trim().min(1).max(100).required(),
      docId: objectId.required(),
    }),
  },
  contentVersionId: {
    params: Joi.object({ id: objectId.required() }),
  },
  contentVersionCompare: {
    query: Joi.object({
      a: objectId.required(),
      b: objectId.required(),
    }),
  },
  activityLogList: {
    query: Joi.object({
      actor: objectId.allow(''),
      action: Joi.string().trim().max(100).allow(''),
      from: isoDate.allow(''),
      to: isoDate.allow(''),
      page: Joi.number().integer().min(1).default(1),
      limit: Joi.number().integer().min(1).max(100).default(20),
    }),
  },
};

module.exports = { schemas };
