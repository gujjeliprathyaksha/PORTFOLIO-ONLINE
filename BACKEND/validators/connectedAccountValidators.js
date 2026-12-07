const Joi = require('joi');
const { safeHttpUrl } = require('./contentValidators');
const { objectId } = require('./common');

const platforms = [
  'github',
  'linkedin',
  'instagram',
  'facebook',
  'x',
  'youtube',
  'behance',
  'dribbble',
  'medium',
  'stack_overflow',
  'leetcode',
  'hackerrank',
  'codechef',
  'personal_website',
  'other',
];

function requiredSafeUrl() {
  return Joi.string().trim().custom((value, helpers) => {
    if (!value) return helpers.error('string.empty');
    const result = safeHttpUrl.validate(value);
    return result.error ? helpers.error('any.invalid') : value;
  }).required();
}

function optionalSafeUrl() {
  return Joi.string().trim().allow('').custom((value, helpers) => {
    if (!value) return value;
    const result = safeHttpUrl.validate(value);
    return result.error ? helpers.error('any.invalid') : value;
  }).default('');
}

const fields = {
  platform: Joi.string().valid(...platforms),
  platformName: Joi.string().trim().max(100).allow('').when('platform', {
    is: 'other',
    then: Joi.string().trim().min(1).max(100).required(),
    otherwise: Joi.string().trim().max(100).allow('').default(''),
  }),
  username: Joi.string().trim().max(100).allow('').default(''),
  profileUrl: requiredSafeUrl(),
  profileImageUrl: optionalSafeUrl(),
  visibility: Joi.string().valid('public', 'private', 'hidden', 'dashboard').default('private'),
  isFeatured: Joi.boolean().default(false),
  order: Joi.number().integer().min(0).default(0),
};

const create = Joi.object({
  ...fields,
  platform: fields.platform.required(),
});

const update = Joi.object({
  platform: fields.platform.optional(),
  platformName: Joi.string().trim().max(100).allow('').when('platform', {
    is: 'other',
    then: Joi.string().trim().min(1).max(100).required(),
  }),
  username: Joi.string().trim().max(100).allow(''),
  profileUrl: Joi.string().trim().custom((value, helpers) => {
    if (!value) return helpers.error('string.empty');
    const result = safeHttpUrl.validate(value);
    return result.error ? helpers.error('any.invalid') : value;
  }),
  profileImageUrl: Joi.string().trim().allow('').custom((value, helpers) => {
    if (!value) return value;
    const result = safeHttpUrl.validate(value);
    return result.error ? helpers.error('any.invalid') : value;
  }),
  visibility: Joi.string().valid('public', 'private', 'hidden', 'dashboard'),
  isFeatured: Joi.boolean(),
  order: Joi.number().integer().min(0),
}).min(1);

const publicList = Joi.object({
  q: Joi.string().trim().max(100).allow('').default(''),
  platform: Joi.string().valid(...platforms),
  page: Joi.number().integer().min(1).default(1),
  limit: Joi.number().integer().min(1).max(100).default(20),
});

const adminList = Joi.object({
  q: Joi.string().trim().max(100).allow('').default(''),
  platform: Joi.string().valid(...platforms),
  visibility: Joi.string().valid('public', 'private', 'hidden', 'dashboard'),
});

const visibility = Joi.object({
  visibility: Joi.string().valid('public', 'private', 'hidden', 'dashboard').required(),
});

const id = Joi.object({
  id: objectId.required(),
});

const reorder = Joi.object({
  items: Joi.array().items(Joi.object({
    id: objectId.required(),
    order: Joi.number().integer().min(0).required(),
  })).min(1).max(100).required(),
});

module.exports = {
  adminList,
  create,
  id,
  platforms,
  publicList,
  reorder,
  update,
  visibility,
};
