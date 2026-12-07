const crypto = require('crypto');
const slugify = require('slugify');
const Workspace = require('../models/Workspace');

function normalizePublicSlug(value) {
  return slugify(value, { lower: true, strict: true, trim: true });
}

async function generatePublicSlug(name) {
  let base = normalizePublicSlug(name).slice(0, 50).replace(/-+$/g, '') || 'portfolio';
  if (base.length < 3) base = `portfolio-${base}`.slice(0, 50);
  let candidate = base;

  for (let attempt = 0; attempt < 10; attempt += 1) {
    if (!await Workspace.exists({ publicSlug: candidate })) return candidate;
    const suffix = crypto.randomBytes(3).toString('hex');
    candidate = `${base.slice(0, 43).replace(/-+$/g, '')}-${suffix}`;
  }

  throw new Error('Could not generate an available workspace slug');
}

module.exports = { generatePublicSlug, normalizePublicSlug };
