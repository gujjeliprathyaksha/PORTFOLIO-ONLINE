const {
  WorkspaceGithubConnection,
  WorkspaceProject,
} = require('../models/workspaceScopedModels');
const ApiError = require('../utils/ApiError');
const { sendSuccess } = require('../utils/response');
const githubService = require('../services/githubService');
const projectService = require('../services/projectService');
const workspaceAssetService = require('../services/workspaceAssetService');

async function getConnection(req, res) {
  const scope = workspaceAssetService.getScope(req);
  const connection = await WorkspaceGithubConnection.findOne({
    _id: req.workspace.id,
    ...scope,
  });
  return sendSuccess(res, {
    connected: Boolean(connection),
    connection: connection ? {
      username: connection.username,
      profileUrl: `https://github.com/${encodeURIComponent(connection.username)}`,
      lastSyncedAt: connection.lastSyncedAt,
    } : null,
  });
}

async function connect(req, res) {
  const profile = await githubService.getPublicProfileForUsername(req.body.username);
  if (profile.username.toLowerCase() !== req.body.username.toLowerCase()) {
    throw new ApiError(404, 'GITHUB_RESOURCE_NOT_FOUND', 'GitHub profile was not found');
  }
  const scope = workspaceAssetService.getScope(req);
  const connection = await WorkspaceGithubConnection.findOneAndUpdate(
    { _id: req.workspace.id, ...scope },
    {
      $set: { username: profile.username },
      $setOnInsert: { lastSyncedAt: null },
    },
    { upsert: true, new: true, runValidators: true },
  );
  return sendSuccess(res, {
    connection: {
      username: connection.username,
      profileUrl: profile.profileUrl,
      publicRepos: profile.publicRepos,
      followers: profile.followers,
      avatarUrl: profile.avatarUrl,
      lastSyncedAt: connection.lastSyncedAt,
    },
  });
}

async function disconnect(req, res) {
  const deleted = await WorkspaceGithubConnection.findOneAndDelete({
    _id: req.workspace.id,
    ...workspaceAssetService.getScope(req),
  });
  if (!deleted) throw new ApiError(404, 'NOT_FOUND', 'GitHub account is not connected');
  return sendSuccess(res, { disconnected: true });
}

async function listRepositories(req, res) {
  const scope = workspaceAssetService.getScope(req);
  const connection = await WorkspaceGithubConnection.findOne({
    _id: req.workspace.id,
    ...scope,
  });
  if (!connection) {
    throw new ApiError(409, 'GITHUB_NOT_CONNECTED', 'Connect a GitHub username first');
  }

  const repositories = await githubService.getPublicRepositoriesForUsername(connection.username);
  const available = repositories.filter((repository) => (
    req.query.includeForks || !repository.isFork
  ));
  const start = (req.query.page - 1) * req.query.limit;
  const items = available.slice(start, start + req.query.limit);
  connection.lastSyncedAt = new Date();
  await connection.save();
  return sendSuccess(res, {
    items,
    pagination: {
      page: req.query.page,
      limit: req.query.limit,
      total: available.length,
      pages: Math.ceil(available.length / req.query.limit),
    },
  });
}

async function importRepository(req, res) {
  const scope = workspaceAssetService.getScope(req);
  const connection = await WorkspaceGithubConnection.findOne({
    _id: req.workspace.id,
    ...scope,
  });
  if (!connection) {
    throw new ApiError(409, 'GITHUB_NOT_CONNECTED', 'Connect a GitHub username first');
  }

  const repositories = await githubService.getPublicRepositoriesForUsername(connection.username);
  const repository = repositories.find(
    (item) => item.name.toLowerCase() === req.params.name.toLowerCase(),
  );
  if (!repository) {
    throw new ApiError(404, 'GITHUB_RESOURCE_NOT_FOUND', 'Repository was not found');
  }

  const existing = await WorkspaceProject.findOne({
    ...scope,
    githubUrl: repository.url,
  });
  if (existing) {
    return sendSuccess(res, {
      item: await workspaceAssetService.serializeDocument(existing, req),
      imported: false,
    });
  }

  const data = await projectService.beforeSave({
    title: { en: repository.name },
    shortDescription: {
      en: repository.description || `${repository.name} GitHub repository`,
    },
    category: 'github',
    techStack: repository.language ? [repository.language] : [],
    status: 'completed',
    githubUrl: repository.url,
  }, { operation: 'create', model: WorkspaceProject, scope });
  const project = await WorkspaceProject.create({
    ...data,
    githubUrl: repository.url,
    isFeatured: false,
    isVisible: false,
    publicationStatus: 'draft',
    publishedAt: null,
    ...scope,
  });
  return sendSuccess(res, {
    item: await workspaceAssetService.serializeDocument(project, req),
    imported: true,
  }, 201);
}

module.exports = {
  connect,
  disconnect,
  getConnection,
  importRepository,
  listRepositories,
};
