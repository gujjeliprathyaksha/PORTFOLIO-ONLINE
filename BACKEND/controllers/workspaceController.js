const Workspace = require('../models/Workspace');
const ApiError = require('../utils/ApiError');
const { sendSuccess } = require('../utils/response');
const { getAuthenticatedWorkspaceContext } = require('../middleware/workspaceContext');

function workspaceSummary(workspace) {
  return {
    id: workspace.id,
    isActive: workspace.isActive,
    publicSlug: workspace.publicSlug || null,
    isPublished: workspace.isPublished,
    publishedAt: workspace.publishedAt,
    createdAt: workspace.createdAt,
    updatedAt: workspace.updatedAt,
  };
}

async function getCurrent(req, res) {
  const context = getAuthenticatedWorkspaceContext(req);
  const workspace = await Workspace.findById(context.id);
  if (!workspace || !workspace._id.equals(req.admin._id)) {
    throw new ApiError(404, 'NOT_FOUND', 'Workspace not found');
  }

  return sendSuccess(res, { workspace: workspaceSummary(workspace) });
}

async function getById(req, res) {
  const context = getAuthenticatedWorkspaceContext(req);
  if (req.params.id !== context.id) {
    throw new ApiError(404, 'NOT_FOUND', 'Workspace not found');
  }

  return getCurrent(req, res);
}

module.exports = { getById, getCurrent };
