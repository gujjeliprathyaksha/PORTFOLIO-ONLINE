const express = require('express');
const Joi = require('joi');
const asyncHandler = require('../utils/asyncHandler');
const authenticate = require('../middleware/authenticate');
const authorize = require('../middleware/authorize');
const requirePasswordChange = require('../middleware/requirePasswordChange');
const validate = require('../middleware/validate');
const { objectId } = require('../validators/common');
const { schemas } = require('../validators/contentValidators');
const workspaceResumeController = require('../controllers/workspaceResumeController');

const router = express.Router();
const idParams = Joi.object({ id: objectId.required() }).required();
router.use(authenticate, requirePasswordChange, authorize('workspace-owner'));
router.get('/', asyncHandler(workspaceResumeController.list));
router.post(
  '/',
  validate(schemas.workspaceResumeCreate),
  asyncHandler(workspaceResumeController.create),
);
router.patch(
  '/:id/activate',
  validate({ params: idParams }),
  asyncHandler(workspaceResumeController.activate),
);
router.patch(
  '/:id/visibility',
  validate({
    params: idParams,
    body: Joi.object({ isPublic: Joi.boolean().required() }).required(),
  }),
  asyncHandler(workspaceResumeController.setVisibility),
);
router.patch(
  '/:id',
  validate(schemas.workspaceResumeUpdate),
  asyncHandler(workspaceResumeController.update),
);
router.get(
  '/:id',
  validate({ params: idParams }),
  asyncHandler(workspaceResumeController.get),
);
router.delete(
  '/:id',
  validate({ params: idParams }),
  asyncHandler(workspaceResumeController.remove),
);

module.exports = router;
