const env = require('../config/env');
const {
  WorkspaceAchievement,
  WorkspaceAsset,
  WorkspaceCertificate,
  WorkspaceConnectedAccount,
  WorkspaceContactMessage,
  WorkspaceEducation,
  WorkspaceExperience,
  WorkspaceProfile,
  WorkspaceProject,
  WorkspaceResume,
  WorkspaceSettings,
  WorkspaceSkill,
} = require('../models/workspaceScopedModels');
const Workspace = require('../models/Workspace');
const ApiError = require('../utils/ApiError');
const { sendSuccess } = require('../utils/response');
const workspaceAssetService = require('../services/workspaceAssetService');

const sections = [
  ['projects', WorkspaceProject],
  ['skills', WorkspaceSkill],
  ['education', WorkspaceEducation],
  ['experience', WorkspaceExperience],
  ['certificates', WorkspaceCertificate],
  ['achievements', WorkspaceAchievement],
  ['socialAccounts', WorkspaceConnectedAccount],
  ['resumes', WorkspaceResume],
];

function isPresent(value) {
  if (typeof value === 'string') return value.trim().length > 0;
  return Boolean(value);
}

function activityLabel(item, type) {
  const updated = item.updatedAt && item.createdAt
    && item.updatedAt.getTime() > item.createdAt.getTime();
  return {
    id: String(item._id),
    type,
    action: updated ? 'updated' : 'created',
    title: item.title?.en || item.subject || item.originalName || item.name
      || item.institution || item.organization
      || item.role?.en || item.versionLabel || type,
    occurredAt: item.updatedAt || item.createdAt,
  };
}

async function getSummary(req, res) {
  const scope = workspaceAssetService.getScope(req);
  const workspace = await Workspace.findOne({ _id: scope.workspaceId, isActive: true });
  if (!workspace) throw new ApiError(404, 'NOT_FOUND', 'Workspace not found');

  const [profile, settings, sectionCounts, projectDrafts, projectPublished, hiddenCounts,
    activeResumeCount, publicResumeCount, unreadContactCount, totalContactCount,
    privateSocialAccountCount, recentProjects, recentUploads, recentContacts, recentContent] = await Promise.all([
    WorkspaceProfile.findOne(scope),
    WorkspaceSettings.findOne(scope),
    Promise.all(sections.map(async ([name, Model]) => [
      name,
      await Model.countDocuments(scope),
    ])),
    WorkspaceProject.countDocuments({ ...scope, publicationStatus: 'draft' }),
    WorkspaceProject.countDocuments({ ...scope, publicationStatus: 'published' }),
    Promise.all(sections.filter(([name]) => (
      ['skills', 'education', 'experience', 'certificates', 'achievements'].includes(name)
    )).map(async ([name, Model]) => [
      name,
      await Model.countDocuments({ ...scope, isVisible: false }),
    ])),
    WorkspaceResume.countDocuments({ ...scope, isActive: true }),
    WorkspaceResume.countDocuments({ ...scope, isActive: true, isPublic: true }),
    WorkspaceContactMessage.countDocuments({ ...scope, status: 'new' }),
    WorkspaceContactMessage.countDocuments(scope),
    WorkspaceConnectedAccount.countDocuments({ ...scope, visibility: { $ne: 'public' } }),
    WorkspaceProject.find(scope)
      .select('title slug status publicationStatus createdAt updatedAt')
      .sort({ updatedAt: -1, _id: -1 })
      .limit(5),
    WorkspaceAsset.find(scope)
      .select('originalName format bytes createdAt')
      .sort({ createdAt: -1, _id: -1 })
      .limit(5),
    WorkspaceContactMessage.find(scope)
      .select('subject createdAt updatedAt')
      .sort({ createdAt: -1, _id: -1 })
      .limit(5),
    Promise.all(sections.map(async ([name, Model]) => ({
      type: name,
      items: await Model.find(scope)
        .select('title.en name institution organization role.en versionLabel createdAt updatedAt')
        .sort({ updatedAt: -1, _id: -1 })
        .limit(5),
    }))),
  ]);
  const counts = Object.fromEntries(sectionCounts);
  const hidden = Object.fromEntries(hiddenCounts);
  const completionFields = {
    fullName: profile?.fullName,
    professionalTitle: profile?.headline?.en,
    introduction: profile?.introduction?.en,
    biography: profile?.about?.en || profile?.summary?.en,
    email: profile?.email,
    location: profile?.location,
    photo: profile?.photo?.publicId,
  };
  const completedFields = Object.values(completionFields).filter(isPresent).length;
  const profileCompletion = {
    completed: completedFields,
    total: Object.keys(completionFields).length,
    percentage: Math.round((completedFields / Object.keys(completionFields).length) * 100),
    fields: Object.fromEntries(
      Object.entries(completionFields).map(([field, value]) => [field, isPresent(value)]),
    ),
  };
  const recentActivity = recentContent
    .flatMap(({ type, items }) => items.map((item) => activityLabel(item, type)))
    .concat(recentUploads.map((asset) => activityLabel(asset, 'upload')))
    .concat(recentContacts.map((message) => activityLabel(message, 'contactSubmission')))
    .concat(profile ? [activityLabel(profile, 'profile')] : [])
    .concat(settings ? [activityLabel(settings, 'settings')] : [])
    .sort((a, b) => new Date(b.occurredAt) - new Date(a.occurredAt))
    .slice(0, 10);
  const publicUrl = workspace.publicSlug
    ? `${env.clientUrl.replace(/\/$/, '')}/portfolio/${encodeURIComponent(workspace.publicSlug)}`
    : null;

  return sendSuccess(res, {
    workspace: {
      publicSlug: workspace.publicSlug || null,
      publicUrl,
      isPublished: workspace.isPublished,
      publishedAt: workspace.publishedAt,
      profileVisible: Boolean(profile?.isDiscoverable),
      discoveryEnabled: settings?.publishing?.discoveryEnabled !== false,
    },
    profileCompletion,
    counts: {
      profile: profile ? 1 : 0,
      settings: settings ? 1 : 0,
      ...counts,
      contactSubmissions: totalContactCount,
      unreadContactSubmissions: unreadContactCount,
      privateSocialAccounts: privateSocialAccountCount,
      assets: await WorkspaceAsset.countDocuments(scope),
    },
    contentStatus: {
      projectDrafts,
      projectPublished,
      hidden,
      activeResumeCount,
      publicResumeCount,
    },
    recentProjects: recentProjects.map((project) => ({
      id: project.id,
      title: project.title,
      slug: project.slug,
      status: project.status,
      publicationStatus: project.publicationStatus,
      updatedAt: project.updatedAt,
    })),
    recentUploads: recentUploads.map((asset) => ({
      id: asset.id,
      originalName: asset.originalName,
      format: asset.format,
      bytes: asset.bytes,
      createdAt: asset.createdAt,
      downloadPath: `/api/workspace/uploads/${asset.id}/download`,
    })),
    recentActivity,
  });
}

module.exports = { getSummary };
