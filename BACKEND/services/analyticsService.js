const AnalyticsEvent = require('../models/AnalyticsEvent');
const { sanitizeText } = require('../utils/sanitizeText');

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
  return AnalyticsEvent.create({
    type,
    target: sanitizeText(target, 120).trim(),
    section: sanitizeText(section, 120).trim(),
    referrerHost: getReferrerHost(req),
    day: createdAt.toISOString().slice(0, 10),
    createdAt,
  });
}

module.exports = { trackEvent };
