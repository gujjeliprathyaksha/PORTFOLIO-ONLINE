const express = require('express');
const asyncHandler = require('../utils/asyncHandler');
const authenticate = require('../middleware/authenticate');
const authorize = require('../middleware/authorize');
const requirePasswordChange = require('../middleware/requirePasswordChange');
const validate = require('../middleware/validate');
const workspaceContentController = require('../controllers/workspaceContentController');

const router = express.Router();
router.use(authenticate, requirePasswordChange, authorize('workspace-owner'));

for (const name of Object.keys(workspaceContentController.resourceConfigs)) {
  const resource = workspaceContentController.getResource(name);
  router.get(`/${name}`, validate(resource.listSchema), asyncHandler(resource.list));
  router.post(
    `/${name}`,
    validate(resource.createSchema),
    asyncHandler(resource.create),
  );
  router.put(
    `/${name}/reorder`,
    validate({ body: require('../validators/contentValidators').schemas.reorder.body }),
    asyncHandler(resource.reorder),
  );
  router.get(
    `/${name}/:id`,
    validate(resource.idSchema),
    asyncHandler(resource.get),
  );
  router.patch(
    `/${name}/:id`,
    validate(resource.updateSchema),
    asyncHandler(resource.update),
  );
  router.delete(
    `/${name}/:id`,
    validate(resource.idSchema),
    asyncHandler(resource.remove),
  );
  router.patch(
    `/${name}/:id/visibility`,
    validate(resource.visibilitySchema),
    asyncHandler(resource.setVisibility),
  );
  if (resource.publicationSchema) {
    router.patch(
      `/${name}/:id/publication`,
      validate(resource.publicationSchema),
      asyncHandler(resource.setPublication),
    );
  }
}

module.exports = router;
