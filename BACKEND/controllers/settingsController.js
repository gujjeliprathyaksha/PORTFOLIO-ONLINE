const Settings = require('../models/Settings');
const { sendSuccess } = require('../utils/response');
const activityService = require('../services/activityService');
const versionService = require('../services/versionService');
const githubService = require('../services/githubService');
const { sanitizeLocalizedText, sanitizeText } = require('../utils/sanitizeText');

function sanitizeSettings(data) {
  const sanitized = { ...data };
  if (sanitized.navigation) {
    sanitized.navigation = sanitized.navigation.map((item) => ({
      ...item,
      key: sanitizeText(item.key, 50),
      label: sanitizeText(item.label, 100),
    }));
  }
  if (sanitized.siteTitle) {
    sanitized.siteTitle = sanitizeLocalizedText(sanitized.siteTitle, 5000);
  }
  if (sanitized.aiSettings) {
    sanitized.aiSettings = { ...sanitized.aiSettings };
    for (const field of ['assistantName', 'extraInstructions']) {
      if (sanitized.aiSettings[field] !== undefined) {
        const maximumLength = field === 'assistantName' ? 100 : 5000;
        sanitized.aiSettings[field] = sanitizeText(
          sanitized.aiSettings[field],
          maximumLength,
        );
      }
    }
  }
  return sanitized;
}

function setNestedFields(document, values, prefix = '') {
  for (const [key, value] of Object.entries(values)) {
    const path = prefix ? `${prefix}.${key}` : key;
    if (value && typeof value === 'object' && !Array.isArray(value)) {
      setNestedFields(document, value, path);
    } else {
      document.set(path, value);
    }
  }
}

function serializeSettings(settings) {
  const data = settings.toObject({ versionKey: false });
  delete data.singletonKey;
  return data;
}

function publicSettings(settings) {
  return {
    siteTitle: settings.siteTitle,
    defaultLanguage: settings.defaultLanguage,
    enabledLanguages: settings.enabledLanguages,
    theme: {
      defaultMode: settings.theme.defaultMode,
      accentColor: settings.theme.accentColor,
      fontFamily: settings.theme.fontFamily,
      radius: settings.theme.radius,
    },
    publishing: {
      robotsIndex: settings.publishing.robotsIndex,
      sitemapEnabled: settings.publishing.sitemapEnabled,
      discoveryEnabled: settings.publishing.discoveryEnabled,
    },
    seo: {
      title: settings.seo.title,
      description: settings.seo.description,
      socialImageUrl: settings.seo.socialImageUrl,
    },
    githubUsername: settings.githubUsername,
    features: {
      blog: settings.features.blog,
      terminal: settings.features.terminal,
      voice: settings.features.voice,
      github: settings.features.github,
      aiAssistant: settings.features.aiAssistant,
    },
    resume: {
      defaultTemplate: settings.resume.defaultTemplate,
      showEmail: settings.resume.showEmail,
      showPhone: settings.resume.showPhone,
    },
    aiSettings: {
      assistantName: settings.aiSettings.assistantName,
      maxHistory: settings.aiSettings.maxHistory,
    },
  };
}

async function getPublicSettings(_req, res) {
  const settings = await Settings.findOne({ singletonKey: 'site' }) || new Settings();
  return sendSuccess(res, { settings: publicSettings(settings) });
}

async function getAdminSettings(_req, res) {
  const settings = await Settings.findOne({ singletonKey: 'site' }) || new Settings();
  return sendSuccess(res, { settings: serializeSettings(settings) });
}

async function putSettings(req, res) {
  let settings = await Settings.findOne({ singletonKey: 'site' });
  const isUpdate = Boolean(settings);
  const data = sanitizeSettings(req.body);

  await versionService.snapshot(
    Settings.modelName,
    settings,
    req.admin._id,
    req.get('x-change-note'),
  );

  if (!settings) {
    settings = await Settings.create({ ...data, singletonKey: 'site' });
  } else {
    setNestedFields(settings, data);
    settings = await settings.save();
  }

  await githubService.clearCache();
  await activityService.log({
    actor: req.admin._id,
    action: isUpdate ? 'settings_updated' : 'settings_created',
    entityType: 'settings',
    entityId: settings._id,
    meta: { fields: Object.keys(data) },
    req,
  });

  return sendSuccess(res, { settings: serializeSettings(settings) });
}

module.exports = {
  getAdminSettings,
  getPublicSettings,
  publicSettings,
  putSettings,
  sanitizeSettings,
};
