const Project = require('../models/Project');
const ApiError = require('../utils/ApiError');
const { sendSuccess } = require('../utils/response');
const { escapeRegex } = require('../utils/regex');
const cacheService = require('../services/cacheService');
const { publicListKey } = require('../utils/cacheKeys');

function publishedFilter() {
  return {
    isVisible: true,
    $or: [
      { publicationStatus: 'published' },
      { publicationStatus: { $exists: false } },
    ],
  };
}

function serializePublicProject(item) {
  const data = item.toObject ? item.toObject({ versionKey: false }) : item;
  return {
    title: data.title,
    slug: data.slug,
    shortDescription: data.shortDescription,
    description: data.description,
    category: data.category,
    techStack: data.techStack,
    features: data.features,
    challenges: data.challenges,
    architecture: data.architecture,
    caseStudy: data.caseStudy,
    screenshots: (data.screenshots || []).map((asset) => ({
      url: asset.url,
      resourceType: asset.resourceType,
      format: asset.format,
      alt: asset.alt,
      width: asset.width,
      height: asset.height,
    })),
    architectureImage: data.architectureImage ? {
      url: data.architectureImage.url,
      resourceType: data.architectureImage.resourceType,
      format: data.architectureImage.format,
      alt: data.architectureImage.alt,
      width: data.architectureImage.width,
      height: data.architectureImage.height,
    } : null,
    githubUrl: data.githubUrl,
    liveUrl: data.liveUrl,
    status: data.status,
    startDate: data.startDate,
    endDate: data.endDate,
    isFeatured: data.isFeatured,
    order: data.order,
  };
}

function serializePublicProjectListItem(item) {
  const data = item.toObject ? item.toObject({ versionKey: false }) : item;
  return {
    title: data.title,
    slug: data.slug,
    shortDescription: data.shortDescription,
    category: data.category,
    techStack: data.techStack,
    screenshots: (data.screenshots || []).slice(0, 1).map((asset) => ({
      url: asset.url,
      resourceType: asset.resourceType,
      format: asset.format,
      alt: asset.alt,
      width: asset.width,
      height: asset.height,
    })),
    architectureImage: data.architectureImage ? {
      url: data.architectureImage.url,
      resourceType: data.architectureImage.resourceType,
      format: data.architectureImage.format,
      alt: data.architectureImage.alt,
      width: data.architectureImage.width,
      height: data.architectureImage.height,
    } : null,
    status: data.status,
    startDate: data.startDate,
    endDate: data.endDate,
    isFeatured: data.isFeatured,
    order: data.order,
  };
}

async function listPublicProjects(req, res) {
  const cacheKey = publicListKey('Project', req.query);
  const cached = await cacheService.get(cacheKey);
  if (cached) return sendSuccess(res, cached);

  const { search, category, tech, featured, page, limit } = req.query;
  const filter = publishedFilter();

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
      .select('title slug shortDescription description category techStack features challenges architecture caseStudy screenshots architectureImage githubUrl liveUrl status startDate endDate isFeatured order')
      .sort({ order: 1, createdAt: -1, _id: 1 })
      .skip((page - 1) * limit)
      .limit(limit),
    Project.countDocuments(filter),
  ]);

  const payload = {
    items: items.map(serializePublicProjectListItem),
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
  const item = await Project.findOne({ slug: req.params.slug, ...publishedFilter() });
  if (!item) {
    throw new ApiError(404, 'NOT_FOUND', 'Project not found');
  }
  return sendSuccess(res, { item: serializePublicProject(item) });
}

module.exports = { getPublicProject, listPublicProjects };
