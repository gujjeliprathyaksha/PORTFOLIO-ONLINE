const Project = require('../models/Project');
const ApiError = require('../utils/ApiError');
const { sendSuccess } = require('../utils/response');
const { escapeRegex } = require('../utils/regex');
const cacheService = require('../services/cacheService');
const { publicListKey } = require('../utils/cacheKeys');

async function listPublicProjects(req, res) {
  const cacheKey = publicListKey('Project', req.query);
  const cached = await cacheService.get(cacheKey);
  if (cached) return sendSuccess(res, cached);

  const { search, category, tech, featured, page, limit } = req.query;
  const filter = { isVisible: true };

  if (category) filter.category = category;
  if (tech) filter.techStack = tech;
  if (featured) filter.isFeatured = true;
  if (search) {
    const matcher = new RegExp(escapeRegex(search), 'i');
    filter.$or = [
      { 'title.en': matcher },
      { techStack: matcher },
    ];
  }

  const [items, total] = await Promise.all([
    Project.find(filter)
      .select('title slug shortDescription category techStack screenshots architectureImage status startDate endDate isFeatured isVisible order')
      .sort({ order: 1, createdAt: -1, _id: 1 })
      .skip((page - 1) * limit)
      .limit(limit),
    Project.countDocuments(filter),
  ]);

  const payload = {
    items,
    pagination: {
      page,
      limit,
      total,
      pages: Math.ceil(total / limit),
    },
  };
  await cacheService.set(cacheKey, payload, 60);
  return sendSuccess(res, payload);
}

async function getPublicProject(req, res) {
  const item = await Project.findOne({ slug: req.params.slug, isVisible: true });
  if (!item) {
    throw new ApiError(404, 'NOT_FOUND', 'Project not found');
  }
  return sendSuccess(res, { item });
}

module.exports = { getPublicProject, listPublicProjects };
