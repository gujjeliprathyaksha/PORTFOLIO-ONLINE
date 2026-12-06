const ConnectedAccount = require('../models/ConnectedAccount');
const Profile = require('../models/Profile');
const { sendSuccess } = require('../utils/response');
const { escapeRegex } = require('../utils/regex');
const { sanitizeText } = require('../utils/sanitizeText');
const { discoverableProfileFilter } = require('../utils/publicContentFilters');

function publicDto(account) {
  return {
    id: account.id,
    platform: account.platform,
    platformName: account.platformName,
    username: account.username,
    profileUrl: account.profileUrl,
    profileImageUrl: account.profileImageUrl,
    connectionMethod: 'manual',
    connectionStatus: 'unverified',
    lastSyncedAt: null,
    statistics: null,
    isFeatured: account.isFeatured,
    order: account.order,
  };
}

async function listPublic(req, res) {
  const profileIsDiscoverable = await Profile.exists(discoverableProfileFilter());
  const page = req.query.page;
  const limit = req.query.limit;
  const filter = { visibility: 'public' };

  if (!profileIsDiscoverable) {
    filter._id = { $exists: false };
  }
  if (req.query.platform) filter.platform = req.query.platform;
  if (req.query.q) {
    const matcher = new RegExp(escapeRegex(req.query.q), 'i');
    filter.$or = [
      { platformName: matcher },
      { username: matcher },
      { platform: matcher },
    ];
  }

  const [accounts, total] = await Promise.all([
    ConnectedAccount.find(filter)
      .select('platform platformName username profileUrl profileImageUrl isFeatured order')
      .sort({ isFeatured: -1, order: 1, _id: 1 })
      .skip((page - 1) * limit)
      .limit(limit),
    ConnectedAccount.countDocuments(filter),
  ]);

  return sendSuccess(res, {
    items: accounts.map(publicDto),
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  });
}

function beforeSave(data, { document } = {}) {
  const platform = data.platform || (document && document.platform);
  const accountData = {
    ...data,
    ...(platform && platform !== 'other' ? { platformName: '' } : {}),
  };

  return {
    ...accountData,
    ...(accountData.platformName !== undefined
      ? { platformName: sanitizeText(accountData.platformName, 100) }
      : {}),
    ...(accountData.username !== undefined
      ? { username: sanitizeText(accountData.username, 100) }
      : {}),
    connectionMethod: 'manual',
    connectionStatus: 'unverified',
    lastSyncedAt: null,
  };
}

module.exports = { beforeSave, listPublic };
