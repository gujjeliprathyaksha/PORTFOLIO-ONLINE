const Joi = require('joi');
const AnalyticsEvent = require('../models/AnalyticsEvent');

const datePattern = /^\d{4}-\d{2}-\d{2}$/;

const schemas = {
  track: {
    body: Joi.object({
      type: Joi.string().valid(...AnalyticsEvent.eventTypes).required(),
      target: Joi.string().trim().max(120).allow(''),
      section: Joi.string().trim().max(120).allow(''),
    }),
  },
  dateRange: {
    query: Joi.object({
      from: Joi.string().pattern(datePattern).allow(''),
      to: Joi.string().pattern(datePattern).allow(''),
    }),
  },
  timeseries: {
    query: Joi.object({
      from: Joi.string().pattern(datePattern).allow(''),
      to: Joi.string().pattern(datePattern).allow(''),
      type: Joi.string().valid(...AnalyticsEvent.eventTypes).allow(''),
      interval: Joi.string().valid('day', 'month').allow('').default('day'),
    }),
  },
};

module.exports = { datePattern, schemas };
