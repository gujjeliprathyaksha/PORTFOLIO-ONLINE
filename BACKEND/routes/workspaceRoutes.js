const express = require('express');
const Joi = require('joi');
const asyncHandler = require('../utils/asyncHandler');
const authenticate = require('../middleware/authenticate');
const authorize = require('../middleware/authorize');
const requirePasswordChange = require('../middleware/requirePasswordChange');
const validate = require('../middleware/validate');
const { objectId } = require('../validators/common');
const workspaceController = require('../controllers/workspaceController');

const router = express.Router();

router.use(authenticate, requirePasswordChange, authorize('workspace-owner'));
router.get('/', asyncHandler(workspaceController.getCurrent));
router.get(
  '/:id',
  validate({ params: Joi.object({ id: objectId.required() }).required() }),
  asyncHandler(workspaceController.getById),
);

module.exports = router;
