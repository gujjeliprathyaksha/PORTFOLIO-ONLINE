const express = require('express');
const asyncHandler = require('../utils/asyncHandler');
const authenticate = require('../middleware/authenticate');
const validate = require('../middleware/validate');
const csrfProtection = require('../middleware/csrfProtection');
const { forgotPasswordLimiter, loginLimiter } = require('../middleware/authRateLimiters');
const { schemas } = require('../validators/authValidators');
const authController = require('../controllers/authController');

const router = express.Router();

router.post('/login', csrfProtection, loginLimiter, validate(schemas.login), asyncHandler(authController.login));
router.post('/refresh', csrfProtection, asyncHandler(authController.refresh));
router.post('/logout', csrfProtection, asyncHandler(authController.logout));
router.get('/me', authenticate, asyncHandler(authController.me));
router.patch(
  '/change-password',
  authenticate,
  validate(schemas.changePassword),
  asyncHandler(authController.changePassword),
);
router.post(
  '/forgot-password',
  forgotPasswordLimiter,
  validate(schemas.forgotPassword),
  asyncHandler(authController.forgotPassword),
);
router.post(
  '/reset-password',
  validate(schemas.resetPassword),
  asyncHandler(authController.resetPassword),
);

module.exports = router;
