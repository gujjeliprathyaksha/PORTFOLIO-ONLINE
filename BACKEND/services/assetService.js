const cloudinaryService = require('./cloudinaryService');

function assetKey(asset) {
  return `${asset.publicId}:${asset.resourceType}`;
}

function collectAssets(value, found = []) {
  if (!value) return found;
  if (Array.isArray(value)) {
    value.forEach((item) => collectAssets(item, found));
    return found;
  }
  if (typeof value !== 'object') return found;
  if (
    typeof value.publicId === 'string'
    && value.publicId.startsWith('portfolio/')
    && value.resourceType
  ) {
    found.push(value);
    return found;
  }
  Object.values(value).forEach((item) => collectAssets(item, found));
  return found;
}

async function deleteAssetsBestEffort(assets) {
  const uniqueAssets = new Map(collectAssets(assets).map((asset) => [assetKey(asset), asset]));

  await Promise.all([...uniqueAssets.values()].map(async (asset) => {
    try {
      await cloudinaryService.destroyAsset(asset.publicId, asset.resourceType);
    } catch (error) {
      console.error('Cloudinary asset cleanup failed:', error.code || error.name);
    }
  }));
}

async function deleteReplacedAssets(previousValue, currentValue) {
  const retained = new Set(collectAssets(currentValue).map(assetKey));
  const removed = collectAssets(previousValue).filter((asset) => !retained.has(assetKey(asset)));
  await deleteAssetsBestEffort(removed);
}

module.exports = { deleteAssetsBestEffort, deleteReplacedAssets };
