const assetService = require('./assetService');

function toPlainDocument(document) {
  if (!document) return null;
  return document.toObject
    ? document.toObject({ depopulate: true, flattenMaps: true })
    : document;
}

async function afterSave(document, { previousDoc }) {
  await assetService.deleteReplacedAssets(
    toPlainDocument(previousDoc),
    toPlainDocument(document),
  );
}

async function afterDelete(document) {
  await assetService.deleteAssetsBestEffort(toPlainDocument(document));
}

module.exports = { afterDelete, afterSave };
