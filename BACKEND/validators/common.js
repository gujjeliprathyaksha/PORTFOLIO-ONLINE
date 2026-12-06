const Joi = require('joi');

const objectId = Joi.string().hex().length(24);
const language = Joi.string().valid('en', 'te', 'hi');

module.exports = { language, objectId };
