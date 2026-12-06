const express = require('express');
const asyncHandler = require('../utils/asyncHandler');
const contactRateLimiter = require('../middleware/contactRateLimiter');
const validate = require('../middleware/validate');
const { schemas } = require('../validators/messageValidators');
const contactController = require('../controllers/contactController');

const router = express.Router();

router.post(
  '/',
  contactRateLimiter,
  contactController.skipHoneypot,
  validate(schemas.contact),
  asyncHandler(contactController.submitContact),
);

module.exports = router;
