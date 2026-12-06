const ActivityLog = require('../models/ActivityLog');
const ApiError = require('../utils/ApiError');
const { sendSuccess } = require('../utils/response');

function dateBound(value, endOfDay = false) {
  const date = new Date(value);
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    date.setUTCHours(endOfDay ? 23 : 0, endOfDay ? 59 : 0, endOfDay ? 59 : 0, endOfDay ? 999 : 0);
  }
  return date;
}

async function list(req, res) {
  const { actor, action, from, to, page, limit } = req.query;
  const filter = { workspaceId: 'single-owner' };
  if (actor) filter.actor = actor;
  if (action) filter.action = action;
  if (from || to) {
    const createdAt = {};
    if (from) createdAt.$gte = dateBound(from);
    if (to) createdAt.$lte = dateBound(to, true);
    if (from && to && createdAt.$gte > createdAt.$lte) {
      throw new ApiError(400, 'VALIDATION_ERROR', 'from must not be after to');
    }
    filter.createdAt = createdAt;
  }

  const [items, total] = await Promise.all([
    ActivityLog.find(filter)
      .populate('actor', 'name email role')
      .sort({ createdAt: -1, _id: -1 })
      .skip((page - 1) * limit)
      .limit(limit),
    ActivityLog.countDocuments(filter),
  ]);
  return sendSuccess(res, {
    items,
    pagination: { page, limit, total, pages: Math.ceil(total / limit) },
  });
}

module.exports = { list };
