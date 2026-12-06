const express = require('express');
const asyncHandler = require('../utils/asyncHandler');
const crudFactory = require('../utils/crudFactory');
const authenticate = require('../middleware/authenticate');
const requirePasswordChange = require('../middleware/requirePasswordChange');
const validate = require('../middleware/validate');
const Testimonial = require('../models/Testimonial');
const testimonialService = require('../services/testimonialService');
const { schemas } = require('../validators/contentValidators');
const { listTestimonials } = require('../controllers/portfolioContentController');

const testimonials = crudFactory({
  model: Testimonial,
  resourceName: 'testimonial',
  allowedFilters: ['status', 'isVisible'],
  beforeSave: testimonialService.beforeSave,
});

const publicRouter = express.Router();
publicRouter.get('/', validate(schemas.testimonialList), asyncHandler(listTestimonials));

const adminRouter = express.Router();
adminRouter.use(authenticate, requirePasswordChange);
adminRouter.get('/', validate(schemas.testimonialAdminList), asyncHandler(testimonials.list));
adminRouter.post('/', validate(schemas.testimonialCreate), asyncHandler(testimonials.create));
adminRouter.patch('/reorder', validate(schemas.reorder), asyncHandler(testimonials.reorder));
adminRouter.patch('/:id/status', validate(schemas.testimonialStatus), asyncHandler(testimonials.update));
adminRouter.patch('/:id/visibility', validate(schemas.testimonialVisibility), asyncHandler(testimonials.toggleVisibility));
adminRouter.get('/:id', validate(schemas.testimonialId), asyncHandler(testimonials.get));
adminRouter.patch('/:id', validate(schemas.testimonialUpdate), asyncHandler(testimonials.update));
adminRouter.delete('/:id', validate(schemas.testimonialId), asyncHandler(testimonials.remove));

module.exports = { adminRouter, publicRouter };
