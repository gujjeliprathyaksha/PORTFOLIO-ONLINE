const Joi = require('joi');
const { objectId } = require('./common');

const email = Joi.string().trim().lowercase().email().max(254).required();
const bcryptPassword = Joi.string()
  .max(72)
  .custom((value, helpers) => {
    if (Buffer.byteLength(value, 'utf8') > 72) {
      return helpers.error('string.max', { limit: 72 });
    }

    return value;
  });
const password = bcryptPassword
  .min(10)
  .max(72)
  .pattern(/[A-Za-z]/)
  .pattern(/\d/)
  .required();

const schemas = {
  login: {
    body: Joi.object({
      email,
      password: bcryptPassword.min(1).required(),
    }).required(),
  },
  forgotPassword: {
    body: Joi.object({ email }).required(),
  },
  resetPassword: {
    body: Joi.object({
      token: Joi.string().hex().length(64).required(),
      newPassword: password,
    }).required(),
  },
  changePassword: {
    body: Joi.object({
      currentPassword: bcryptPassword.min(1).required(),
      newPassword: password,
    }).required(),
  },
  createAdmin: {
    body: Joi.object({
      name: Joi.string().trim().min(1).max(100).required(),
      email,
    }).required(),
  },
  createWorkspaceOwner: {
    body: Joi.object({
      name: Joi.string().trim().min(1).max(100).required(),
      email,
    }).required(),
  },
  updateAdminStatus: {
    params: Joi.object({
      id: objectId.required(),
    }).required(),
    body: Joi.object({
      isActive: Joi.boolean().required(),
    }).required(),
  },
};

module.exports = { schemas, password };
