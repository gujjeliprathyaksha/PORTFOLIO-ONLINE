const express = require('express');
const asyncHandler = require('../utils/asyncHandler');
const crudFactory = require('../utils/crudFactory');
const validate = require('../middleware/validate');
const authenticate = require('../middleware/authenticate');
const requirePasswordChange = require('../middleware/requirePasswordChange');
const Project = require('../models/Project');
const projectService = require('../services/projectService');
const { schemas } = require('../validators/contentValidators');
const { getPublicProject, listPublicProjects } = require('../controllers/projectController');

const projects = crudFactory({
  model: Project,
  resourceName: 'project',
  searchableFields: ['title.en', 'techStack'],
  allowedFilters: ['category', 'status', 'isVisible', 'isFeatured'],
  publicProjection: 'title slug shortDescription category techStack screenshots architectureImage status startDate endDate isFeatured isVisible order',
  beforeSave: projectService.beforeSave,
  afterSave: projectService.afterSave,
  afterDelete: projectService.afterDelete,
});

const publicRouter = express.Router();
publicRouter.get(
  '/',
  validate(schemas.projectList),
  asyncHandler(listPublicProjects),
);
publicRouter.get(
  '/:slug',
  validate(schemas.projectSlug),
  asyncHandler(getPublicProject),
);

const adminRouter = express.Router();
adminRouter.use(authenticate, requirePasswordChange);
adminRouter.get(
  '/',
  validate(schemas.projectAdminList),
  asyncHandler(projects.list),
);
adminRouter.post(
  '/',
  validate(schemas.projectCreate),
  asyncHandler(projects.create),
);
adminRouter.patch(
  '/reorder',
  validate(schemas.reorder),
  asyncHandler(projects.reorder),
);
adminRouter.patch(
  '/:id/visibility',
  validate(schemas.projectVisibility),
  asyncHandler(projects.toggleVisibility),
);
adminRouter.patch(
  '/:id/publication',
  validate(schemas.projectPublication),
  asyncHandler(projects.update),
);
adminRouter.get(
  '/:id',
  validate(schemas.projectId),
  asyncHandler(projects.get),
);
adminRouter.patch(
  '/:id',
  validate(schemas.projectUpdate),
  asyncHandler(projects.update),
);
adminRouter.delete(
  '/:id',
  validate(schemas.projectId),
  asyncHandler(projects.remove),
);

module.exports = { adminRouter, publicRouter };
