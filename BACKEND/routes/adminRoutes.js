const express = require('express');
const asyncHandler = require('../utils/asyncHandler');
const authenticate = require('../middleware/authenticate');
const authorize = require('../middleware/authorize');
const requirePasswordChange = require('../middleware/requirePasswordChange');
const validate = require('../middleware/validate');
const { schemas } = require('../validators/authValidators');
const adminController = require('../controllers/adminController');

const router = express.Router();

router.use(authenticate, requirePasswordChange, authorize('superadmin'));
router.post(
  '/',
  validate(schemas.createAdmin),
  asyncHandler(adminController.createAdmin),
);
router.patch(
  '/:id/status',
  validate(schemas.updateAdminStatus),
  asyncHandler(adminController.updateAdminStatus),
);

module.exports = router;
