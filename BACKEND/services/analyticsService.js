const AnalyticsEvent = require('../models/AnalyticsEvent');
const { sanitizeText } = require('../utils/sanitizeText');
const crypto = require('node:crypto');

function getReferrerHost(req) {
  const referrer = req && req.get('referer');
  if (!referrer) return '';

  try {
    return new URL(referrer).hostname.slice(0, 253);
  } catch (_error) {
    return '';
  }
}

function trackEvent({ type, target = '', section = '', req, createdAt = new Date() }) {
  const dedupeKey = req?.get?.('x-analytics-event-id');
  const record = {
    workspaceId: 'single-owner',
    type,
    target: sanitizeText(target, 120).trim(),
    section: sanitizeText(section, 120).trim(),
    referrerHost: getReferrerHost(req),
    day: createdAt.toISOString().slice(0, 10),
    createdAt,
  };
  if (dedupeKey) {
    record.dedupeKey = crypto.createHash('sha256').update(dedupeKey).digest('hex');
  }
  if (!record.dedupeKey) return AnalyticsEvent.create(record);
  return AnalyticsEvent.findOneAndUpdate(
    { workspaceId: 'single-owner', dedupeKey: record.dedupeKey },
    { $setOnInsert: record },
    { upsert: true, new: true, includeResultMetadata: true },
  );
}

module.exports = { trackEvent };
