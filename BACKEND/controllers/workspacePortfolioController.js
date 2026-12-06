const Workspace = require('../models/Workspace');
const Admin = require('../models/Admin');
const {
  WorkspaceAchievement,
  WorkspaceCertificate,
  WorkspaceConnectedAccount,
  WorkspaceEducation,
  WorkspaceExperience,
  WorkspaceProfile,
  WorkspaceProject,
  WorkspaceResume,
  WorkspaceSettings,
  WorkspaceSkill,
} = require('../models/workspaceScopedModels');
const ApiError = require('../utils/ApiError');
const { sendSuccess } = require('../utils/response');
const profileController = require('./profileController');
const settingsController = require('./settingsController');
const workspaceAssetService = require('../services/workspaceAssetService');

async function findPublishedWorkspace(slug) {
  const workspace = await Workspace.findOne({
    publicSlug: slug,
    isActive: true,
    isPublished: true,
  });
  if (!workspace) return null;

  const owner = await Admin.findOne({
    _id: workspace._id,
    role: 'workspace-owner',
    isActive: true,
  }).select('_id');
  return owner ? workspace : null;
}

async function isPortfolioDiscoverable(workspace) {
  const scope = { workspaceId: workspace._id, ownerUserId: workspace._id };
  const [profile, settings] = await Promise.all([
    WorkspaceProfile.findOne({ ...scope, isDiscoverable: true }).select('_id'),
    WorkspaceSettings.findOne(scope).select('publishing.discoveryEnabled'),
  ]);
  return Boolean(profile && settings?.publishing?.discoveryEnabled !== false);
}

async function serializeMany(documents, scope) {
  return Promise.all(documents.map(
    (document) => workspaceAssetService.serializeDocument(
      document,
      null,
      scope,
      { exposePublicId: false },
    ),
  ));
}

async function getOwnerPreview(req, res) {
  const scope = workspaceAssetService.getScope(req);
  const workspace = await Workspace.findOne({ _id: scope.workspaceId, isActive: true });
  if (!workspace || !workspace._id.equals(req.admin._id)) {
    throw new ApiError(404, 'NOT_FOUND', 'Workspace not found');
  }

  const [
    profile,
    settings,
    projects,
    skills,
    education,
    experience,
    certificates,
    achievements,
    connectedAccounts,
    resumes,
  ] = await Promise.all([
    WorkspaceProfile.findOne(scope),
    WorkspaceSettings.findOne(scope),
    WorkspaceProject.find(scope).sort({ order: 1, _id: 1 }),
    WorkspaceSkill.find(scope).sort({ order: 1, _id: 1 }),
    WorkspaceEducation.find(scope).sort({ order: 1, _id: 1 }),
    WorkspaceExperience.find(scope).sort({ order: 1, _id: 1 }),
    WorkspaceCertificate.find(scope).sort({ order: 1, _id: 1 }),
    WorkspaceAchievement.find(scope).sort({ order: 1, _id: 1 }),
    WorkspaceConnectedAccount.find(scope).sort({ order: 1, _id: 1 }),
    WorkspaceResume.find(scope).sort({ updatedAt: -1, _id: 1 }),
  ]);
  const serializeOwner = (document) => workspaceAssetService.serializeDocument(document, req);
  const serializeOwnerMany = (documents) => Promise.all(documents.map(serializeOwner));

  return sendSuccess(res, {
    workspace: {
      publicSlug: workspace.publicSlug || null,
      isPublished: workspace.isPublished,
      publishedAt: workspace.publishedAt,
    },
    profile: profile ? await serializeOwner(profile) : null,
    settings: settings ? await serializeOwner(settings) : null,
    projects: await serializeOwnerMany(projects),
    skills: await serializeOwnerMany(skills),
    education: await serializeOwnerMany(education),
    experience: await serializeOwnerMany(experience),
    certificates: await serializeOwnerMany(certificates),
    achievements: await serializeOwnerMany(achievements),
    connectedAccounts: await serializeOwnerMany(connectedAccounts),
    resumes: await serializeOwnerMany(resumes),
  });
}

async function getPublicPortfolio(req, res) {
  const workspace = await findPublishedWorkspace(req.params.slug);
  if (!workspace) throw new ApiError(404, 'NOT_FOUND', 'Portfolio not found');

  const scope = {
    workspaceId: workspace._id,
    ownerUserId: workspace._id,
  };
  const [profile, settings] = await Promise.all([
    WorkspaceProfile.findOne({ ...scope, isDiscoverable: true }),
    WorkspaceSettings.findOne(scope),
  ]);
  if (!profile || settings?.publishing?.discoveryEnabled === false) {
    throw new ApiError(404, 'NOT_FOUND', 'Portfolio not found');
  }

  const publishedBefore = new Date();
  const [
    projects,
    skills,
    education,
    experience,
    certificates,
    achievements,
    connectedAccounts,
    resumes,
  ] = await Promise.all([
    WorkspaceProject.find({
      ...scope,
      isVisible: true,
      publicationStatus: 'published',
      publishedAt: { $lte: publishedBefore },
    }).sort({ order: 1, _id: 1 }),
    WorkspaceSkill.find({ ...scope, isVisible: true }).sort({ order: 1, _id: 1 }),
    WorkspaceEducation.find({ ...scope, isVisible: true }).sort({ order: 1, _id: 1 }),
    WorkspaceExperience.find({ ...scope, isVisible: true }).sort({ order: 1, _id: 1 }),
    WorkspaceCertificate.find({ ...scope, isVisible: true }).sort({ order: 1, _id: 1 }),
    WorkspaceAchievement.find({ ...scope, isVisible: true }).sort({ order: 1, _id: 1 }),
    WorkspaceConnectedAccount.find({ ...scope, visibility: 'public' })
      .sort({ isFeatured: -1, order: 1, _id: 1 }),
    WorkspaceResume.find({
      ...scope,
      isActive: true,
      isPublic: true,
    }).select('title versionLabel locale file updatedAt').sort({ updatedAt: -1, _id: 1 }),
  ]);

  const publicProfile = profileController.serializeProfile(profile, true);
  if (profile.aboutVisible) {
    Object.assign(publicProfile, {
      about: profile.about,
      professionalInterests: profile.professionalInterests,
      careerGoals: profile.careerGoals,
      keyStrengths: profile.keyStrengths,
    });
  } else {
    delete publicProfile.careerObjective;
    delete publicProfile.summary;
  }
  if (!profile.showEmail) delete publicProfile.email;
  const publicProjectIds = new Set(projects.map((project) => String(project._id)));
  const publicSkills = skills.map((skill) => {
    const data = skill.toObject({ depopulate: true, versionKey: false });
    data.relatedProjectIds = (data.relatedProjectIds || [])
      .filter((id) => publicProjectIds.has(String(id)));
    return data;
  });
  const publicEducation = education.map((item) => {
    const data = item.toObject({ depopulate: true, versionKey: false });
    data.supportingDocuments = (data.supportingDocuments || [])
      .filter((document) => document.isPublic);
    return data;
  });
  const publicAchievements = achievements.map((item) => {
    const data = item.toObject({ depopulate: true, versionKey: false });
    if (!data.proofDocument?.isPublic) data.proofDocument = null;
    return data;
  });
  const [
    serializedProfile,
    serializedProjects,
    serializedSkills,
    serializedEducation,
    serializedExperience,
    serializedCertificates,
    serializedAchievements,
    serializedResumes,
  ] = await Promise.all([
    workspaceAssetService.serializeDocument(
      publicProfile,
      null,
      scope,
      { exposePublicId: false },
    ),
    serializeMany(projects, scope),
    serializeMany(publicSkills, scope),
    serializeMany(publicEducation, scope),
    serializeMany(experience, scope),
    serializeMany(certificates, scope),
    serializeMany(publicAchievements, scope),
    serializeMany(resumes, scope),
  ]);

  return sendSuccess(res, {
    workspace: {
      slug: workspace.publicSlug,
      publishedAt: workspace.publishedAt,
    },
    profile: serializedProfile,
    settings: {
      ...settingsController.publicSettings(settings || new WorkspaceSettings()),
      navigation: (settings?.navigation || [])
        .filter((item) => item.isVisible)
        .map((item) => ({ key: item.key, label: item.label, order: item.order })),
    },
    projects: serializedProjects,
    skills: serializedSkills,
    education: serializedEducation,
    experience: serializedExperience,
    certificates: serializedCertificates,
    achievements: serializedAchievements,
    connectedAccounts: connectedAccounts.map((account) => ({
      platform: account.platform,
      platformName: account.platformName,
      username: account.username,
      profileUrl: account.profileUrl,
      profileImageUrl: account.profileImageUrl,
      connectionMethod: account.connectionMethod,
      connectionStatus: account.connectionStatus,
      isFeatured: account.isFeatured,
      order: account.order,
    })),
    resumes: serializedResumes,
  });
}

module.exports = {
  findPublishedWorkspace,
  getOwnerPreview,
  getPublicPortfolio,
  isPortfolioDiscoverable,
};
