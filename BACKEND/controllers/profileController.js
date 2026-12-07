const Profile = require('../models/Profile');
const ApiError = require('../utils/ApiError');
const { sendSuccess } = require('../utils/response');
const activityService = require('../services/activityService');
const versionService = require('../services/versionService');
const assetService = require('../services/assetService');
const cacheService = require('../services/cacheService');
const { sanitizeLocalizedText, sanitizeText } = require('../utils/sanitizeText');
const { discoverableProfileFilter } = require('../utils/publicContentFilters');

const LOCALIZED_FIELDS = ['headline', 'introduction', 'careerObjective', 'summary', 'about'];

function sanitizeProfile(data) {
  const sanitized = { ...data };
  for (const field of LOCALIZED_FIELDS) {
    if (sanitized[field]) sanitized[field] = sanitizeLocalizedText(sanitized[field], 5000);
  }
  if (sanitized.seo) {
    sanitized.seo = { ...sanitized.seo };
    if (sanitized.seo.title) {
      sanitized.seo.title = sanitizeLocalizedText(sanitized.seo.title, 300);
    }
    if (sanitized.seo.description) {
      sanitized.seo.description = sanitizeLocalizedText(sanitized.seo.description, 5000);
    }
    if (sanitized.seo.keywords) {
      sanitized.seo.keywords = sanitized.seo.keywords.map((value) => sanitizeText(value, 100));
    }
  }
  for (const [field, maximumLength] of [['fullName', 150], ['location', 200]]) {
    if (sanitized[field] !== undefined) {
      sanitized[field] = sanitizeText(sanitized[field], maximumLength);
    }
  }
  if (sanitized.languagesKnown) {
    sanitized.languagesKnown = sanitized.languagesKnown.map((value) => sanitizeText(value, 60));
  }
  for (const field of ['professionalInterests', 'careerGoals', 'keyStrengths']) {
    if (sanitized[field]) {
      sanitized[field] = sanitized[field].map((value) => sanitizeText(value, 200));
    }
  }
  if (sanitized.photo && sanitized.photo.alt) {
    sanitized.photo = { ...sanitized.photo, alt: sanitizeText(sanitized.photo.alt, 300) };
  }
  if (sanitized.socialLinks) {
    sanitized.socialLinks = sanitized.socialLinks.map((link) => ({
      ...link,
      label: link.label ? sanitizeText(link.label, 100) : link.label,
    }));
  }
  return sanitized;
}

function serializeProfile(profile, isPublic = false) {
  const data = profile.toObject({ versionKey: false });
  const publicData = {
    fullName: data.fullName,
    headline: data.headline,
    introduction: data.introduction,
    careerObjective: data.careerObjective,
    summary: data.summary,
    location: data.location,
    languagesKnown: data.languagesKnown,
    email: data.email,
    photo: data.photo,
    socialLinks: data.socialLinks,
    showPhone: data.showPhone,
    isFeatured: data.isFeatured,
  };
  if (data.showPhone) publicData.phone = data.phone;
  if (data.seo) {
    publicData.seo = {
      title: data.seo.title,
      description: data.seo.description,
      keywords: data.seo.keywords,
      ogImage: data.seo.ogImage,
    };
  }
  if (isPublic) return publicData;
  return data;
}

async function getPublicProfile(_req, res) {
  const profile = await Profile.findOne(discoverableProfileFilter());
  if (!profile) {
    throw new ApiError(404, 'NOT_FOUND', 'Profile has not been saved');
  }

  return sendSuccess(res, { profile: serializeProfile(profile, true) });
}

async function getAdminProfile(_req, res) {
  const profile = await Profile.findOne({ singletonKey: 'profile' });
  if (!profile) {
    throw new ApiError(404, 'NOT_FOUND', 'Profile has not been saved');
  }

  return sendSuccess(res, { profile: serializeProfile(profile) });
}

async function putProfile(req, res) {
  const previous = await Profile.findOne({ singletonKey: 'profile' });
  const previousPhoto = previous ? previous.photo : null;
  const data = sanitizeProfile(req.body);

  await versionService.snapshot(
    Profile.modelName,
    previous,
    req.admin._id,
    req.get('x-change-note'),
  );

  let profile;
  if (previous) {
    previous.set(data);
    profile = await previous.save();
  } else {
    profile = await Profile.create({ ...data, singletonKey: 'profile' });
  }

  await cacheService.invalidateContent(Profile.modelName);
  await assetService.deleteReplacedAssets(previousPhoto, profile.photo);

  await activityService.log({
    actor: req.admin._id,
    action: previous ? 'profile_updated' : 'profile_created',
    entityType: 'profile',
    entityId: profile._id,
    meta: { fields: Object.keys(data) },
    req,
  });

  return sendSuccess(res, { profile: serializeProfile(profile) });
}

module.exports = {
  getAdminProfile,
  getPublicProfile,
  putProfile,
  sanitizeProfile,
  serializeProfile,
};
