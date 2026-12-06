const express = require('express');
const asyncHandler = require('../utils/asyncHandler');
const authenticate = require('../middleware/authenticate');
const requirePasswordChange = require('../middleware/requirePasswordChange');
const validate = require('../middleware/validate');
const { schemas } = require('../validators/contentValidators');
const { importManualData, previewManualImport } = require('../controllers/linkedinController');

const router = express.Router();
router.use(authenticate, requirePasswordChange);
router.post(
  '/preview-manual',
  validate(schemas.linkedinPreview),
  asyncHandler(previewManualImport),
);
router.post(
  '/import-manual',
  validate(schemas.linkedinImport),
  asyncHandler(importManualData),
);

module.exports = router;
