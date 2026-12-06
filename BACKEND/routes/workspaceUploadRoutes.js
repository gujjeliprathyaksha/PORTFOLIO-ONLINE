const express = require('express');
const Joi = require('joi');
const asyncHandler = require('../utils/asyncHandler');
const authenticate = require('../middleware/authenticate');
const authorize = require('../middleware/authorize');
const requirePasswordChange = require('../middleware/requirePasswordChange');
const uploadFile = require('../middleware/uploadMiddleware');
const validate = require('../middleware/validate');
const { objectId } = require('../validators/common');
const workspaceUploadController = require('../controllers/workspaceUploadController');

const router = express.Router();

router.use(authenticate, requirePasswordChange, authorize('workspace-owner'));
router.get('/', asyncHandler(workspaceUploadController.list));
router.post('/', uploadFile.single('file'), asyncHandler(workspaceUploadController.upload));
router.get(
  '/:id/download',
  validate({ params: Joi.object({ id: objectId.required() }).required() }),
  asyncHandler(workspaceUploadController.download),
);
router.get(
  '/:id',
  validate({ params: Joi.object({ id: objectId.required() }).required() }),
  asyncHandler(workspaceUploadController.get),
);
router.delete(
  '/:id',
  validate({ params: Joi.object({ id: objectId.required() }).required() }),
  asyncHandler(workspaceUploadController.remove),
);

module.exports = router;
