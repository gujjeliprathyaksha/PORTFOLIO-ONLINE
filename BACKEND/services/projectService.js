const slugify = require('slugify');
const Project = require('../models/Project');
const assetService = require('./assetService');
const { sanitizeLocalizedText, sanitizeText } = require('../utils/sanitizeText');

const LOCALIZED_FIELDS = [
  'title',
  'shortDescription',
  'description',
  'architecture',
  'caseStudy',
];

async function uniqueSlug(title, model = Project, scope = {}) {
  const base = slugify(title || '', { lower: true, strict: true, trim: true }) || 'project';
  let candidate = base;
  let suffix = 2;

  while (await model.exists({ ...scope, slug: candidate })) {
    candidate = `${base}-${suffix}`;
    suffix += 1;
  }

  return candidate;
}

async function beforeSave(data, {
  operation,
  model = Project,
  scope = {},
} = {}) {
  const sanitized = { ...data };

  for (const field of ['githubUrl', 'liveUrl']) {
    if (sanitized[field] !== undefined) {
      sanitized[field] = sanitizeText(sanitized[field], 500).trim();
    }
  }

  if (sanitized.publicationStatus === 'published' && !sanitized.publishedAt) {
    sanitized.publishedAt = new Date();
  }
  if (sanitized.publicationStatus === 'draft') {
    sanitized.publishedAt = null;
  }

  for (const field of LOCALIZED_FIELDS) {
    if (sanitized[field]) {
      sanitized[field] = sanitizeLocalizedText(sanitized[field], 5000);
    }
  }

  if (sanitized.category !== undefined) {
    sanitized.category = sanitizeText(sanitized.category, 100);
  }
  if (sanitized.techStack) {
    sanitized.techStack = sanitized.techStack.map((technology) => sanitizeText(technology, 100));
  }
  if (sanitized.features) {
    sanitized.features = sanitized.features.map((feature) => sanitizeLocalizedText(feature, 5000));
  }
  if (sanitized.challenges) {
    sanitized.challenges = sanitized.challenges.map((challenge) => ({
      challenge: sanitizeLocalizedText(challenge.challenge, 5000),
      solution: sanitizeLocalizedText(challenge.solution, 5000),
    }));
  }
  if (sanitized.screenshots) {
    sanitized.screenshots = sanitized.screenshots.map((asset) => ({
      ...asset,
      alt: sanitizeText(asset.alt || '', 300),
    }));
  }
  if (sanitized.architectureImage) {
    sanitized.architectureImage = {
      ...sanitized.architectureImage,
      alt: sanitizeText(sanitized.architectureImage.alt || '', 300),
    };
  }
  if (sanitized.thumbnail) {
    sanitized.thumbnail = {
      ...sanitized.thumbnail,
      alt: sanitizeText(sanitized.thumbnail.alt || '', 300),
    };
  }

  if (operation === 'create') {
    sanitized.slug = await uniqueSlug(sanitized.title.en, model, scope);
  }

  return sanitized;
}

function documentAssets(document) {
  if (!document) return [];
  const plain = document.toObject
    ? document.toObject({ depopulate: true, flattenMaps: true })
    : document;
  return [plain.architectureImage, plain.thumbnail, ...(plain.screenshots || [])].filter(Boolean);
}

async function afterSave(document, { previousDoc }) {
  await assetService.deleteReplacedAssets(
    documentAssets(previousDoc),
    documentAssets(document),
  );
}

async function afterDelete(document) {
  await assetService.deleteAssetsBestEffort(documentAssets(document));
}

module.exports = { afterDelete, afterSave, beforeSave, documentAssets, uniqueSlug };
