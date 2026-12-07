const { sendSuccess } = require('../utils/response');
const githubService = require('../services/githubService');
const Project = require('../models/Project');
const projectService = require('../services/projectService');
const ApiError = require('../utils/ApiError');

async function getRepositories(req, res) {
  const result = await githubService.getRepositories({
    includeForks: req.query.includeForks,
    page: req.query.page,
    limit: req.query.limit,
    adminView: Boolean(req.admin),
  });
  return sendSuccess(res, result);
}

async function getProfile(_req, res) {
  return sendSuccess(res, await githubService.getProfile());
}

async function getReadmePreview(req, res) {
  const username = await githubService.getConnectionStatus();
  if (!username.configured) {
    throw new ApiError(503, 'GITHUB_UNAVAILABLE', 'GitHub is not configured');
  }
  if (req.params.owner.toLowerCase() !== username.username.toLowerCase()) {
    throw new ApiError(404, 'GITHUB_RESOURCE_NOT_FOUND', 'GitHub resource was not found');
  }
  return sendSuccess(res, await githubService.getReadmePreview(req.params.repo));
}

async function getConnectionStatus(_req, res) {
  return sendSuccess(res, await githubService.getConnectionStatus());
}

async function configureConnection(req, res) {
  return sendSuccess(
    res,
    await githubService.configureConnection(req.body.username),
  );
}

async function setSelectedRepositories(req, res) {
  return sendSuccess(
    res,
    await githubService.setSelectedRepositories(req.body.repositories),
  );
}

async function refreshRepositories(_req, res) {
  const result = await githubService.getRepositories({
    includeForks: true,
    forceRefresh: true,
    adminView: true,
  });
  return sendSuccess(res, result);
}

async function importRepository(req, res) {
  const result = await githubService.getRepositories({
    includeForks: true,
    limit: 100,
    adminView: true,
  });
  const repository = result.items.find((item) => item.name === req.params.name);
  if (!repository) {
    throw new ApiError(404, 'GITHUB_RESOURCE_NOT_FOUND', 'Repository was not found');
  }

  const existing = await Project.findOne({ githubUrl: repository.url });
  if (existing) return sendSuccess(res, { item: existing, imported: false });

  const slug = await projectService.uniqueSlug(repository.name);
  const item = await Project.create({
    title: { en: repository.name },
    slug,
    shortDescription: {
      en: repository.description || `${repository.name} GitHub repository`,
    },
    category: 'github',
    techStack: repository.language ? [repository.language] : [],
    status: 'completed',
    githubUrl: repository.url,
    isFeatured: false,
    isVisible: false,
    publicationStatus: 'draft',
  });
  await githubService.setSelectedRepositories([
    ...(await githubService.getConnectionStatus()).selectedRepositories,
    repository.name,
  ]);
  return sendSuccess(res, { item, imported: true }, 201);
}

module.exports = {
  configureConnection,
  getConnectionStatus,
  getProfile,
  getReadmePreview,
  getRepositories,
  importRepository,
  refreshRepositories,
  setSelectedRepositories,
};
