const Testimonial = require('../models/Testimonial');
const Service = require('../models/Service');
const CustomSection = require('../models/CustomSection');
const ApiError = require('../utils/ApiError');
const { sendSuccess } = require('../utils/response');
const cacheService = require('../services/cacheService');
const { publicListKey } = require('../utils/cacheKeys');

function publicFilter(now = new Date()) {
  return {
    status: 'published',
    publishedAt: { $lte: now },
    isVisible: true,
  };
}

async function paginatedPublicList(Model, req, res, projection) {
  const cacheKey = publicListKey(Model.modelName, req.query);
  const cached = await cacheService.get(cacheKey);
  if (cached) return sendSuccess(res, cached);

  const { page, limit } = req.query;
  const filter = publicFilter();
  const [items, total] = await Promise.all([
    Model.find(filter)
      .select(projection)
      .sort({ order: 1, publishedAt: -1, _id: 1 })
      .skip((page - 1) * limit)
      .limit(limit),
    Model.countDocuments(filter),
  ]);
  const payload = {
    items,
    pagination: { page, limit, total, pages: Math.ceil(total / limit) },
  };
  await cacheService.set(cacheKey, payload, 60);
  return sendSuccess(res, payload);
}

async function listTestimonials(req, res) {
  return paginatedPublicList(
    Testimonial,
    req,
    res,
    'name role company quote avatar rating publishedAt order',
  );
}

async function listServices(req, res) {
  return paginatedPublicList(
    Service,
    req,
    res,
    'title slug summary description icon publishedAt order',
  );
}

async function getService(req, res) {
  const item = await Service.findOne({
    ...publicFilter(),
    slug: req.params.slug,
  }).select('title slug summary description icon publishedAt order');
  if (!item) throw new ApiError(404, 'NOT_FOUND', 'Service not found');
  return sendSuccess(res, { item });
}

async function listCustomSections(req, res) {
  return paginatedPublicList(
    CustomSection,
    req,
    res,
    'key title content publishedAt order',
  );
}

async function getCustomSection(req, res) {
  const item = await CustomSection.findOne({
    ...publicFilter(),
    key: req.params.key,
  }).select('key title content publishedAt order');
  if (!item) throw new ApiError(404, 'NOT_FOUND', 'Custom section not found');
  return sendSuccess(res, { item });
}

module.exports = {
  getCustomSection,
  getService,
  listCustomSections,
  listServices,
  listTestimonials,
};
