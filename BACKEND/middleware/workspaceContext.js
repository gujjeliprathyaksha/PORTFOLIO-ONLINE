const ApiError = require('../utils/ApiError');

const WORKSPACE_ID = 'single-owner';
const CLIENT_SELECTORS = new Set([
  'tenant',
  'tenantid',
  'tenant_id',
  'workspace',
  'workspaceid',
  'workspace_id',
  'owner',
  'ownerid',
  'owner_id',
]);

function normalizeKey(key) {
  return String(key).trim().toLowerCase().replace(/-/g, '_');
}

function rejectClientWorkspaceSelectors(req, _res, next) {
  const inputs = [
    req.body && typeof req.body === 'object' ? req.body : {},
    req.query && typeof req.query === 'object' ? req.query : {},
    req.params && typeof req.params === 'object' ? req.params : {},
  ];

  for (const input of inputs) {
    if (Object.keys(input).some((key) => CLIENT_SELECTORS.has(normalizeKey(key)))) {
      return next(new ApiError(
        400,
        'WORKSPACE_SELECTOR_NOT_ALLOWED',
        'Workspace identifiers must not be supplied by the client',
      ));
    }
  }

  for (const [key] of Object.entries(req.headers || {})) {
    const normalized = normalizeKey(key);
    const headerName = normalized.startsWith('x_')
      ? normalized.slice(2)
      : normalized;
    if (CLIENT_SELECTORS.has(normalized) || CLIENT_SELECTORS.has(headerName)) {
      return next(new ApiError(
        400,
        'WORKSPACE_SELECTOR_NOT_ALLOWED',
        'Workspace identifiers must not be supplied by the client',
      ));
    }
  }

  return next();
}

function setAuthenticatedWorkspaceContext(
  req,
  admin,
  workspaceId = WORKSPACE_ID,
  assetStorageKey = null,
) {
  req.workspace = {
    id: workspaceId,
    adminId: admin.id,
    role: admin.role,
    assetStorageKey,
  };
  return req.workspace;
}

function getAuthenticatedWorkspaceContext(req) {
  if (!req.admin || !req.workspace) {
    throw new ApiError(401, 'UNAUTHORIZED', 'Authentication is required');
  }
  return req.workspace;
}

module.exports = {
  WORKSPACE_ID,
  getAuthenticatedWorkspaceContext,
  rejectClientWorkspaceSelectors,
  setAuthenticatedWorkspaceContext,
};
