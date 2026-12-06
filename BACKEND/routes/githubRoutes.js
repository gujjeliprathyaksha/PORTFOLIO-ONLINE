const express = require('express');
const Joi = require('joi');
const validate = require('../middleware/validate');
const asyncHandler = require('../utils/asyncHandler');
const { getProfile, getRepositories } = require('../controllers/githubController');

const router = express.Router();
router.get(
  '/repos',
  validate({ query: Joi.object({
    includeForks: Joi.boolean().default(false),
  }) }),
  asyncHandler(getRepositories),
);
router.get('/profile', asyncHandler(getProfile));

module.exports = router;
