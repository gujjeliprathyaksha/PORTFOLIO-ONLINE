const express = require('express');
const asyncHandler = require('../utils/asyncHandler');
const crudFactory = require('../utils/crudFactory');
const validate = require('../middleware/validate');
const Skill = require('../models/Skill');
const { schemas } = require('../validators/contentValidators');
const { sanitizeText } = require('../utils/sanitizeText');

const skills = crudFactory({
  model: Skill,
  resourceName: 'skill',
  searchableFields: ['name', 'category', 'icon'],
  allowedFilters: ['category', 'status', 'levelLabel', 'isVisible'],
  publicProjection: 'name category level levelLabel status icon order isVisible',
  beforeSave(data) {
    return {
      ...data,
      ...(data.name !== undefined ? { name: sanitizeText(data.name, 100) } : {}),
    };
  },
});

const publicRouter = express.Router();
publicRouter.get(
  '/',
  validate({ query: schemas.skillList.query }),
  asyncHandler(skills.publicList),
);

const adminRouter = express.Router();
adminRouter.use(
  require('../middleware/authenticate'),
  require('../middleware/requirePasswordChange'),
);
adminRouter.get(
  '/',
  validate(schemas.skillList),
  asyncHandler(skills.list),
);
adminRouter.post(
  '/',
  validate(schemas.skillCreate),
  asyncHandler(skills.create),
);
adminRouter.patch(
  '/reorder',
  validate(schemas.reorder),
  asyncHandler(skills.reorder),
);
adminRouter.patch(
  '/:id/visibility',
  validate(schemas.skillVisibility),
  asyncHandler(skills.toggleVisibility),
);
adminRouter.get(
  '/:id',
  validate(schemas.skillId),
  asyncHandler(skills.get),
);
adminRouter.patch(
  '/:id',
  validate(schemas.skillUpdate),
  asyncHandler(skills.update),
);
adminRouter.delete(
  '/:id',
  validate(schemas.skillId),
  asyncHandler(skills.remove),
);

module.exports = { adminRouter, publicRouter };
