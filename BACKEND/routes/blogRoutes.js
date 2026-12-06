const express = require('express');
const asyncHandler = require('../utils/asyncHandler');
const crudFactory = require('../utils/crudFactory');
const validate = require('../middleware/validate');
const authenticate = require('../middleware/authenticate');
const requirePasswordChange = require('../middleware/requirePasswordChange');
const Blog = require('../models/Blog');
const blogService = require('../services/blogService');
const contentAssetHooks = require('../services/contentAssetHooks');
const { schemas } = require('../validators/contentValidators');
const { getPublicBlog, listPublicBlogs } = require('../controllers/blogController');

const blogs = crudFactory({
  model: Blog,
  resourceName: 'blog',
  searchableFields: ['title.en', 'title.te', 'title.hi', 'tags', 'category'],
  allowedFilters: ['category', 'status'],
  beforeSave: blogService.beforeSave,
  afterSave: contentAssetHooks.afterSave,
  afterDelete: contentAssetHooks.afterDelete,
});

const publicRouter = express.Router();
publicRouter.get(
  '/',
  validate(schemas.blogList),
  asyncHandler(listPublicBlogs),
);
publicRouter.get(
  '/:slug',
  validate(schemas.blogSlug),
  asyncHandler(getPublicBlog),
);

const adminRouter = express.Router();
adminRouter.use(authenticate, requirePasswordChange);
adminRouter.get(
  '/',
  validate(schemas.blogAdminList),
  asyncHandler(blogs.list),
);
adminRouter.post(
  '/',
  validate(schemas.blogCreate),
  asyncHandler(blogs.create),
);
adminRouter.patch(
  '/:id/status',
  validate(schemas.blogStatus),
  asyncHandler(blogs.update),
);
adminRouter.get(
  '/:id',
  validate(schemas.blogId),
  asyncHandler(blogs.get),
);
adminRouter.patch(
  '/:id',
  validate(schemas.blogUpdate),
  asyncHandler(blogs.update),
);
adminRouter.delete(
  '/:id',
  validate(schemas.blogId),
  asyncHandler(blogs.remove),
);

module.exports = { adminRouter, publicRouter };
