const slugify = require('slugify');
const Blog = require('../models/Blog');
const sanitizeContent = require('./contentSanitization');

async function uniqueSlug(title) {
  const base = slugify(title || '', { lower: true, strict: true, trim: true }) || 'blog';
  let candidate = base;
  let suffix = 2;

  while (await Blog.exists({ slug: candidate })) {
    candidate = `${base}-${suffix}`;
    suffix += 1;
  }

  return candidate;
}

async function beforeSave(data, { operation }) {
  const sanitized = sanitizeContent(data, {
    localizedFields: ['title', 'excerpt', 'content'],
    localizedFieldLimits: { content: 100000 },
    textFields: ['category'],
    textArrayFields: ['tags'],
    assetFields: ['coverImage'],
  });

  if (operation === 'create') {
    sanitized.slug = await uniqueSlug(sanitized.title.en);
  }

  return sanitized;
}

module.exports = { beforeSave, uniqueSlug };
