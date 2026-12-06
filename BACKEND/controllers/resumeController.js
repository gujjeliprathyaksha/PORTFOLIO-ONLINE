const mongoose = require('mongoose');
const Resume = require('../models/Resume');
const ApiError = require('../utils/ApiError');
const { sendSuccess } = require('../utils/response');
const activityService = require('../services/activityService');
const versionService = require('../services/versionService');

async function getActiveResume(_req, res) {
  const resume = await Resume.findOne({ isActive: true })
    .select('file.url versionLabel updatedAt');
  if (!resume) {
    throw new ApiError(404, 'NOT_FOUND', 'No active resume is available');
  }

  return sendSuccess(res, {
    url: resume.file.url,
    versionLabel: resume.versionLabel,
    updatedAt: resume.updatedAt,
  });
}

async function activateResume(req, res) {
  const target = await Resume.findById(req.params.id);
  if (!target) {
    throw new ApiError(404, 'NOT_FOUND', 'resume not found');
  }
  if (target.isActive) {
    return sendSuccess(res, { item: target });
  }

  const currentlyActive = await Resume.find({ isActive: true });
  const changedDocuments = new Map(
    [...currentlyActive, target].map((item) => [item.id, item]),
  );
  await Promise.all([...changedDocuments.values()].map((item) => (
    versionService.snapshot(
      Resume.modelName,
      item,
      req.admin._id,
      (req.get('x-change-note') || '').slice(0, 500),
    )
  )));

  const session = await mongoose.startSession();
  let activated;
  try {
    await session.withTransaction(async () => {
      const selected = await Resume.findById(req.params.id).session(session);
      if (!selected) {
        throw new ApiError(404, 'NOT_FOUND', 'resume not found');
      }

      await Resume.updateMany(
        { isActive: true, _id: { $ne: selected._id } },
        { $set: { isActive: false } },
        { session },
      );
      selected.isActive = true;
      await selected.save({ session });
      activated = selected;
    });
  } finally {
    await session.endSession();
  }

  await activityService.log({
    actor: req.admin._id,
    action: 'resume_activated',
    entityType: 'resume',
    entityId: activated._id,
    meta: { versionLabel: activated.versionLabel },
    req,
  });

  return sendSuccess(res, { item: activated });
}

module.exports = { activateResume, getActiveResume };
