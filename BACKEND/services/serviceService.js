const slugify = require('slugify');
const Service = require('../models/Service');
const { sanitizeLocalizedText, sanitizeText } = require('../utils/sanitizeText');

async function uniqueSlug(title) {
  const base = slugify(title || '', { lower: true, strict: true, trim: true }) || 'service';
  let candidate = base;
  let suffix = 2;
  while (await Service.exists({ slug: candidate })) {
    candidate = `${base}-${suffix}`;
    suffix += 1;
  }
  return candidate;
}

async function beforeSave(data, { operation } = {}) {
  const sanitized = { ...data };
  if (sanitized.title) {
    sanitized.title = sanitizeLocalizedText(sanitized.title, 200);
  }
  if (sanitized.summary) {
    sanitized.summary = sanitizeLocalizedText(sanitized.summary, 2000);
  }
  if (sanitized.description) {
    sanitized.description = sanitizeLocalizedText(sanitized.description, 5000);
  }
  if (sanitized.icon !== undefined) {
    sanitized.icon = sanitizeText(sanitized.icon, 80);
  }
  if (operation === 'create') {
    sanitized.slug = await uniqueSlug(sanitized.title && sanitized.title.en);
  } else {
    delete sanitized.slug;
  }
  return sanitized;
}

module.exports = { beforeSave, uniqueSlug };
