const ContentVersion = require('../models/ContentVersion');
const { sanitizeText } = require('../utils/sanitizeText');

const MAX_VERSIONS_PER_DOCUMENT = 20;

async function snapshot(modelName, previousDoc, adminId, changeNote = '') {
  if (!previousDoc) return null;

  const documentId = previousDoc._id || previousDoc.id;
  const data = previousDoc.toObject
    ? previousDoc.toObject({ depopulate: true, flattenMaps: true })
    : { ...previousDoc };
  delete data.__v;
  await ContentVersion.init();

  let version;
  let snapshotDocument;
  for (let attempt = 0; attempt < 5; attempt += 1) {
    const latest = await ContentVersion.findOne({
      model: modelName,
      docId: documentId,
    }).sort({ version: -1 }).select('version');
    version = (latest ? latest.version : 0) + 1;

    try {
      [snapshotDocument] = await ContentVersion.create([{
        model: modelName,
        docId: documentId,
        version,
        data,
        changedBy: adminId,
        changeNote: sanitizeText(changeNote || '', 500),
      }]);
      break;
    } catch (error) {
      if (error.code !== 11000 || attempt === 4) throw error;
    }
  }

  await ContentVersion.deleteMany({
    model: modelName,
    docId: documentId,
    version: { $lte: version - MAX_VERSIONS_PER_DOCUMENT },
  });

  return snapshotDocument;
}

module.exports = { MAX_VERSIONS_PER_DOCUMENT, snapshot };
