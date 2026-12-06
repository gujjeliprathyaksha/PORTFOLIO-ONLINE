const ApiError = require('./ApiError');
const { sendSuccess } = require('./response');
const activityService = require('../services/activityService');
const versionService = require('../services/versionService');
const cacheService = require('../services/cacheService');
const { publicListKey } = require('./cacheKeys');
const { escapeRegex } = require('./regex');

function crudFactory({
  model,
  resourceName = model.modelName.toLowerCase(),
  searchableFields = [],
  allowedFilters = [],
  publicProjection,
  publicSort,
  beforeSave,
  beforeDelete,
  afterSave,
  afterDelete,
}) {
  async function invalidatePublicCaches() {
    await cacheService.invalidateContent(model.modelName);
  }

  async function getDocument(id) {
    const document = await model.findById(id);
    if (!document) {
      throw new ApiError(404, 'NOT_FOUND', `${resourceName} not found`);
    }

    return document;
  }

  function getChangeNote(req) {
    return (req.get('x-change-note') || '').slice(0, 500);
  }

  async function recordWrite(req, action, document, meta = {}) {
    await activityService.log({
      actor: req.admin._id,
      action: `${resourceName}_${action}`,
      entityType: resourceName,
      entityId: document ? document._id : null,
      meta,
      req,
    });
  }

  async function prepare(data, req, document, operation) {
    if (!beforeSave) return data;
    return (await beforeSave(data, { req, document, operation })) || data;
  }

  async function list(req, res, publicOnly = false) {
    const cacheKey = publicOnly ? publicListKey(model.modelName, req.query) : null;
    if (cacheKey) {
      const cached = await cacheService.get(cacheKey);
      if (cached) return sendSuccess(res, cached);
    }

    const filter = {};

    if (publicOnly) {
      filter.isVisible = true;
    }

    for (const field of allowedFilters) {
      if (publicOnly && field === 'isVisible') continue;
      if (req.query[field] !== undefined) {
        filter[field] = req.query[field];
      }
    }

    const search = (req.query.q || '').trim();
    if (search && searchableFields.length > 0) {
      const matcher = new RegExp(escapeRegex(search), 'i');
      filter.$or = searchableFields.map((field) => ({ [field]: matcher }));
    }

    const sort = publicOnly && publicSort
      ? publicSort
      : { order: 1, createdAt: 1, _id: 1 };
    let query = model.find(filter).sort(sort);
    if (publicOnly && publicProjection) {
      query = query.select(publicProjection);
    }

    const items = await query;
    const payload = { items };
    if (cacheKey) await cacheService.set(cacheKey, payload, 60);
    return sendSuccess(res, payload);
  }

  async function get(req, res) {
    const item = await getDocument(req.params.id);
    return sendSuccess(res, { item });
  }

  async function create(req, res) {
    const data = await prepare(req.body, req, null, 'create');
    await versionService.snapshot(model.modelName, null, req.admin._id, getChangeNote(req));
    const item = await model.create(data);
    await invalidatePublicCaches();
    if (afterSave) {
      await afterSave(item, { previousDoc: null, req, operation: 'create' });
    }
    await recordWrite(req, 'created', item);
    return sendSuccess(res, { item }, 201);
  }

  async function update(req, res) {
    const item = await getDocument(req.params.id);
    const previousData = item.toObject({ depopulate: true, flattenMaps: true });
    const data = await prepare(req.body, req, item, 'update');

    await versionService.snapshot(model.modelName, item, req.admin._id, getChangeNote(req));
    item.set(data);
    await item.save();
    await invalidatePublicCaches();
    if (afterSave) {
      await afterSave(item, { previousDoc: previousData, req, operation: 'update' });
    }
    await recordWrite(req, 'updated', item, { fields: Object.keys(data) });
    return sendSuccess(res, { item });
  }

  async function remove(req, res) {
    const item = await getDocument(req.params.id);
    if (beforeDelete) {
      await beforeDelete(item, { req });
    }
    await versionService.snapshot(model.modelName, item, req.admin._id, getChangeNote(req));
    await item.deleteOne();
    await invalidatePublicCaches();

    if (afterDelete) {
      await afterDelete(item, { req });
    }

    await recordWrite(req, 'deleted', item);
    return sendSuccess(res, { id: item.id });
  }

  async function toggleVisibility(req, res) {
    const item = await getDocument(req.params.id);

    await versionService.snapshot(model.modelName, item, req.admin._id, getChangeNote(req));
    item.isVisible = req.body.isVisible;
    await item.save();
    await invalidatePublicCaches();
    await recordWrite(req, 'visibility_changed', item, { isVisible: item.isVisible });
    return sendSuccess(res, { item });
  }

  async function reorder(req, res) {
    const items = req.body.items;
    const ids = items.map((item) => item.id);

    if (new Set(ids).size !== ids.length) {
      throw new ApiError(400, 'INVALID_REORDER_IDS', 'Reorder IDs must be unique');
    }

    const documents = await model.find({ _id: { $in: ids } });
    if (documents.length !== ids.length) {
      throw new ApiError(400, 'INVALID_REORDER_IDS', 'One or more reorder IDs do not exist');
    }

    await Promise.all(documents.map((document) => (
      versionService.snapshot(model.modelName, document, req.admin._id, getChangeNote(req))
    )));

    const result = await model.bulkWrite(items.map(({ id, order }) => ({
      updateOne: {
        filter: { _id: id },
        update: { $set: { order } },
      },
    })), { ordered: true });

    if (result.matchedCount !== ids.length) {
      throw new ApiError(400, 'INVALID_REORDER_IDS', 'One or more reorder IDs no longer exist');
    }
    await invalidatePublicCaches();

    await Promise.all(items.map(({ id, order }) => (
      recordWrite(req, 'reordered', { _id: id }, { order })
    )));

    const orderedItems = await model.find({ _id: { $in: ids } }).sort({ order: 1, _id: 1 });
    return sendSuccess(res, { items: orderedItems });
  }

  return {
    create,
    get,
    list: (req, res) => list(req, res, false),
    publicList: (req, res) => list(req, res, true),
    remove,
    reorder,
    toggleVisibility,
    update,
  };
}

module.exports = crudFactory;
