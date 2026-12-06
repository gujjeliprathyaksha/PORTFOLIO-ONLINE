const { getAiWorkspaceQuotaSnapshot } = require('../middleware/aiWorkspaceQuota');
const activityService = require('../services/activityService');
const { sendSuccess } = require('../utils/response');

async function getUsage(req, res) {
  const usage = getAiWorkspaceQuotaSnapshot();
  await activityService.log({
    actor: req.admin._id,
    action: 'ai_usage_viewed',
    entityType: 'ai_usage',
    meta: { activeAdmins: usage.items.length },
    req,
  });
  return sendSuccess(res, { usage });
}

module.exports = { getUsage };
