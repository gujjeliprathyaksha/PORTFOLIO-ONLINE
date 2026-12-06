const Translation = require('../models/Translation');
const { sendSuccess } = require('../utils/response');
const activityService = require('../services/activityService');
const versionService = require('../services/versionService');
const { sanitizeText } = require('../utils/sanitizeText');

function entriesObject(translation) {
  return translation ? { ...translation.entries } : {};
}

async function getTranslation(req, res) {
  const translation = await Translation.findOne({ lang: req.params.lang });
  return sendSuccess(res, {
    lang: req.params.lang,
    entries: entriesObject(translation),
  });
}

async function putTranslation(req, res) {
  const lang = req.params.lang;
  const translation = await Translation.findOne({ lang });
  const entries = {
    ...entriesObject(translation),
    ...Object.fromEntries(
      Object.entries(req.body.entries)
        .map(([key, value]) => [key, sanitizeText(value, 500)]),
    ),
  };

  await versionService.snapshot(
    Translation.modelName,
    translation,
    req.admin._id,
    req.get('x-change-note'),
  );

  const updated = translation
    ? Object.assign(translation, { entries })
    : new Translation({ lang, entries });
  await updated.save();

  await activityService.log({
    actor: req.admin._id,
    action: translation ? 'translation_updated' : 'translation_created',
    entityType: 'translation',
    entityId: updated._id,
    meta: { lang, entryCount: Object.keys(req.body.entries).length },
    req,
  });

  return sendSuccess(res, { lang, entries: entriesObject(updated) });
}

module.exports = { getTranslation, putTranslation };
