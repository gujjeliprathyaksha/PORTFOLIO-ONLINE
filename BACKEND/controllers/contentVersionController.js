const { isDeepStrictEqual } = require('node:util');
const ContentVersion = require('../models/ContentVersion');
const activityService = require('../services/activityService');
const versionService = require('../services/versionService');
const cacheService = require('../services/cacheService');
const modelRegistry = require('../utils/modelRegistry');
const ApiError = require('../utils/ApiError');
const { sendSuccess } = require('../utils/response');

function registeredModel(modelName) {
  const model = modelRegistry.getModel(modelName);
  if (!model) {
    throw new ApiError(400, 'INVALID_MODEL', 'The requested model is not registered');
  }
  return model;
}

async function findVersion(id) {
  const version = await ContentVersion.findById(id);
  if (!version) {
    throw new ApiError(404, 'NOT_FOUND', 'Content version not found');
  }
  registeredModel(version.model);
  return version;
}

async function list(req, res) {
  registeredModel(req.query.model);
  const items = await ContentVersion.find({
    model: req.query.model,
    docId: req.query.docId,
  })
    .select('-data')
    .sort({ version: -1, createdAt: -1 });
  return sendSuccess(res, { items });
}

async function get(req, res) {
  const version = await findVersion(req.params.id);
  return sendSuccess(res, { version });
}

async function compare(req, res) {
  const [a, b] = await Promise.all([
    findVersion(req.query.a),
    findVersion(req.query.b),
  ]);
  if (a.model !== b.model || !a.docId.equals(b.docId)) {
    throw new ApiError(400, 'VERSION_MISMATCH', 'Versions must belong to the same document');
  }

  const keys = new Set([
    ...Object.keys(a.data || {}),
    ...Object.keys(b.data || {}),
  ]);
  const changedFields = [...keys]
    .filter((key) => !isDeepStrictEqual(a.data && a.data[key], b.data && b.data[key]))
    .sort();
  return sendSuccess(res, { a, b, changedFields });
}

function stripProtectedFields(value) {
  if (Array.isArray(value)) return value.map(stripProtectedFields);
  if (!value || typeof value !== 'object'
    || value instanceof Date
    || Buffer.isBuffer(value)
    || value._bsontype) {
    return value;
  }

  return Object.fromEntries(Object.entries(value)
    .filter(([key]) => (
      !['_id', '__v', 'createdAt', 'updatedAt'].includes(key)
      && !/(password|resetToken|failedLoginAttempts|lockUntil)/i.test(key)
    ))
    .map(([key, item]) => [key, stripProtectedFields(item)]));
}

async function restore(req, res) {
  const version = await findVersion(req.params.id);
  const restoreData = stripProtectedFields(version.data);
  if (!restoreData || Array.isArray(restoreData) || typeof restoreData !== 'object') {
    throw new ApiError(400, 'INVALID_VERSION_DATA', 'The stored content version cannot be restored');
  }

  const Model = registeredModel(version.model);
  const current = await Model.findById(version.docId);
  if (!current) {
    throw new ApiError(404, 'NOT_FOUND', 'The content document no longer exists');
  }

  await versionService.snapshot(
    version.model,
    current,
    req.admin._id,
    `Before restoring version ${version.version}`,
  );
  current.set(restoreData);
  await current.save();
  await cacheService.invalidateContent(version.model);
  await activityService.log({
    actor: req.admin._id,
    action: 'content_restored',
    entityType: version.model,
    entityId: current._id,
    meta: { versionId: version._id, version: version.version },
    req,
  });
  return sendSuccess(res, { item: current, restoredVersion: version.version });
}

module.exports = { compare, get, list, restore };
