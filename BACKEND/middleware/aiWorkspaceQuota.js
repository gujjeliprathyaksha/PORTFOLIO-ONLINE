const ApiError = require('../utils/ApiError');

const DEFAULT_LIMIT = 20;
const WINDOW_MS = 60 * 60 * 1000;
const usage = new Map();

function getClientKey(req) {
  if (req.admin) return `admin:${req.admin.id}`;
  return `ip:${req.ip || req.socket?.remoteAddress || 'unknown'}`;
}

function aiWorkspaceQuota(req, _res, next) {
  const now = Date.now();
  const key = getClientKey(req);
  let record = usage.get(key);
  if (!record || record.resetAt <= now) {
    record = { count: 0, resetAt: now + WINDOW_MS };
  }
  record.count += 1;
  usage.set(key, record);

  if (record.count > DEFAULT_LIMIT) {
    return next(new ApiError(
      429,
      'AI_QUOTA_EXCEEDED',
      'The workspace AI usage limit has been reached',
    ));
  }
  return next();
}

function resetAiWorkspaceQuota() {
  usage.clear();
}

function getAiWorkspaceQuotaSnapshot(now = Date.now()) {
  const items = [];
  for (const [key, record] of usage.entries()) {
    if (!key.startsWith('admin:') || record.resetAt <= now) continue;

    items.push({
      adminId: key.slice('admin:'.length),
      count: record.count,
      remaining: Math.max(0, DEFAULT_LIMIT - record.count),
      resetAt: new Date(record.resetAt).toISOString(),
    });
  }
  items.sort((left, right) => left.adminId.localeCompare(right.adminId));

  return { limit: DEFAULT_LIMIT, windowMs: WINDOW_MS, items };
}

module.exports = {
  aiWorkspaceQuota,
  getAiWorkspaceQuotaSnapshot,
  resetAiWorkspaceQuota,
};
