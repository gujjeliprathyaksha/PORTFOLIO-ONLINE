const express = require('express');
const authenticate = require('../middleware/authenticate');
const requirePasswordChange = require('../middleware/requirePasswordChange');
const uploadFile = require('../middleware/uploadMiddleware');
const validate = require('../middleware/validate');
const asyncHandler = require('../utils/asyncHandler');
const { schemas } = require('../validators/contentValidators');
const { deleteAsset, uploadAsset } = require('../controllers/uploadController');

const router = express.Router();
router.use(authenticate, requirePasswordChange);
router.post(
  '/',
  uploadFile.single('file'),
  validate(schemas.upload),
  asyncHandler(uploadAsset),
);
router.delete(
  '/',
  validate(schemas.assetDelete),
  asyncHandler(deleteAsset),
);

module.exports = router;
