const express = require('express');
const Joi = require('joi');
const asyncHandler = require('../utils/asyncHandler');
const validate = require('../middleware/validate');
const contactRateLimiter = require('../middleware/contactRateLimiter');
const contactController = require('../controllers/contactController');
const workspacePortfolioController = require('../controllers/workspacePortfolioController');
const workspaceContactController = require('../controllers/workspaceContactController');

const router = express.Router();
router.get(
  '/:slug',
  validate({
    params: Joi.object({
      slug: Joi.string().pattern(/^[a-z0-9]+(?:-[a-z0-9]+)*$/).min(3).max(50).required(),
    }).required(),
  }),
  asyncHandler(workspacePortfolioController.getPublicPortfolio),
);
router.post(
  '/:slug/contact',
  contactRateLimiter,
  contactController.skipHoneypot,
  validate({
    params: Joi.object({
      slug: Joi.string().pattern(/^[a-z0-9]+(?:-[a-z0-9]+)*$/).min(3).max(50).required(),
    }).required(),
    body: Joi.object({
      name: Joi.string().trim().min(2).max(80).required(),
      email: Joi.string().trim().lowercase().email().max(254).required(),
      subject: Joi.string().trim().min(3).max(120).required(),
      message: Joi.string().trim().min(10).max(2000).required(),
      company: Joi.string().trim().max(200).allow(''),
      website: Joi.string().max(500).allow(''),
    }).required(),
  }),
  asyncHandler(workspaceContactController.submit),
);

module.exports = router;
