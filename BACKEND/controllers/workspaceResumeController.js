const mongoose = require('mongoose');
const {
  WorkspaceResume,
} = require('../models/workspaceScopedModels');
const ApiError = require('../utils/ApiError');
const { sendSuccess } = require('../utils/response');
const resumeService = require('../services/resumeService');
const workspaceAssetService = require('../services/workspaceAssetService');

async function list(req, res) {
  const filter = workspaceAssetService.getScope(req);
  const resumes = await WorkspaceResume.find(filter).sort({ createdAt: -1, _id: 1 });
  return sendSuccess(res, {
    items: await Promise.all(
      resumes.map((resume) => workspaceAssetService.serializeDocument(resume, req)),
    ),
  });
}

async function get(req, res) {
  const resume = await WorkspaceResume.findOne({
    _id: req.params.id,
    ...workspaceAssetService.getScope(req),
  });
  if (!resume) throw new ApiError(404, 'NOT_FOUND', 'Resume not found');
  return sendSuccess(res, {
    item: await workspaceAssetService.serializeDocument(resume, req),
  });
}

async function create(req, res) {
  const scope = workspaceAssetService.getScope(req);
  let data = resumeService.beforeSave(req.body);
  data = await workspaceAssetService.validateAssetReferences(data, req);
  const resume = await WorkspaceResume.create({
    ...data,
    isActive: false,
    isPublic: false,
    ...scope,
  });
  return sendSuccess(res, {
    item: await workspaceAssetService.serializeDocument(resume, req),
  }, 201);
}

async function update(req, res) {
  const resume = await WorkspaceResume.findOne({
    _id: req.params.id,
    ...workspaceAssetService.getScope(req),
  });
  if (!resume) throw new ApiError(404, 'NOT_FOUND', 'Resume not found');
  let data = resumeService.beforeSave(req.body);
  data = await workspaceAssetService.validateAssetReferences(data, req);
  resume.set(data);
  await resume.save();
  return sendSuccess(res, {
    item: await workspaceAssetService.serializeDocument(resume, req),
  });
}

async function activate(req, res) {
  const scope = workspaceAssetService.getScope(req);
  const session = await mongoose.startSession();
  let activated;
  try {
    await session.withTransaction(async () => {
      const target = await WorkspaceResume.findOne({
        _id: req.params.id,
        ...scope,
      }).session(session);
      if (!target) throw new ApiError(404, 'NOT_FOUND', 'Resume not found');

      await WorkspaceResume.updateMany(
        { ...scope, isActive: true, _id: { $ne: target._id } },
        { $set: { isActive: false } },
        { session },
      );
      target.isActive = true;
      activated = await target.save({ session });
    });
  } finally {
    await session.endSession();
  }
  return sendSuccess(res, {
    item: await workspaceAssetService.serializeDocument(activated, req),
  });
}

async function setVisibility(req, res) {
  const resume = await WorkspaceResume.findOne({
    _id: req.params.id,
    ...workspaceAssetService.getScope(req),
  });
  if (!resume) throw new ApiError(404, 'NOT_FOUND', 'Resume not found');
  resume.isPublic = req.body.isPublic;
  await resume.save();
  return sendSuccess(res, {
    item: await workspaceAssetService.serializeDocument(resume, req),
  });
}

async function remove(req, res) {
  const resume = await WorkspaceResume.findOne({
    _id: req.params.id,
    ...workspaceAssetService.getScope(req),
  });
  if (!resume) throw new ApiError(404, 'NOT_FOUND', 'Resume not found');
  resumeService.beforeDelete(resume);
  await resume.deleteOne();
  return sendSuccess(res, { id: resume.id, deleted: true });
}

module.exports = {
  activate,
  create,
  get,
  list,
  remove,
  setVisibility,
  update,
};
