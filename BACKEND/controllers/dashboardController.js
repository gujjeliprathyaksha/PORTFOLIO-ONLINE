const ActivityLog = require('../models/ActivityLog');
const AnalyticsEvent = require('../models/AnalyticsEvent');
const CareerMilestone = require('../models/CareerMilestone');
const { JobApplication } = require('../models/JobApplication');
const Notification = require('../models/Notification');
const Profile = require('../models/Profile');
const Project = require('../models/Project');
const Resume = require('../models/Resume');
const Skill = require('../models/Skill');
const githubService = require('../services/githubService');
const { getAuthenticatedWorkspaceContext } = require('../middleware/workspaceContext');
const { sendSuccess } = require('../utils/response');

const DAY_MS = 24 * 60 * 60 * 1000;

function getLastThirtyUtcDays(now) {
  const to = now.toISOString().slice(0, 10);
  const from = new Date(Date.parse(`${to}T00:00:00.000Z`) - (29 * DAY_MS))
    .toISOString()
    .slice(0, 10);
  return { from, to };
}

async function getSummary(req, res) {
  const { id: workspaceId } = getAuthenticatedWorkspaceContext(req);
  const now = new Date();
  const { from, to } = getLastThirtyUtcDays(now);
  const publishedFilter = {
    $or: [
      { publicationStatus: 'published' },
      { publicationStatus: { $exists: false } },
    ],
  };

  const [
    profile,
    projectCount,
    publishedProjectCount,
    draftProjectCount,
    visibleProjectCount,
    skillCount,
    githubStatus,
    pageViews,
    recentActivity,
    unreadNotificationCount,
    resumeCount,
    activeResume,
    jobApplicationCount,
    upcomingInterviewCount,
    careerMilestoneCount,
  ] = await Promise.all([
    Profile.findOne({ singletonKey: 'profile' })
      .select('fullName headline summary')
      .lean(),
    Project.countDocuments(),
    Project.countDocuments(publishedFilter),
    Project.countDocuments({ publicationStatus: 'draft' }),
    Project.countDocuments({ isVisible: true }),
    Skill.countDocuments(),
    githubService.getConnectionStatus(),
    AnalyticsEvent.countDocuments({
      workspaceId,
      type: 'page_view',
      day: { $gte: from, $lte: to },
    }),
    ActivityLog.find({ workspaceId })
      .select('action entityType createdAt')
      .sort({ createdAt: -1 })
      .limit(5)
      .lean(),
    Notification.countDocuments({ workspaceId, isRead: false }),
    Resume.countDocuments(),
    Resume.findOne({ isActive: true })
      .select('title versionLabel updatedAt')
      .lean(),
    JobApplication.countDocuments(),
    JobApplication.countDocuments({
      status: 'interview',
      interviewAt: { $gte: now },
    }),
    CareerMilestone.countDocuments(),
  ]);

  return sendSuccess(res, {
    profile: profile
      ? {
        fullName: profile.fullName,
        headline: profile.headline || null,
        summary: profile.summary || null,
      }
      : null,
    profileCompletionPercent: null,
    projects: {
      total: projectCount,
      published: publishedProjectCount,
      draft: draftProjectCount,
      visible: visibleProjectCount,
    },
    skills: { total: skillCount },
    github: {
      configured: githubStatus.configured,
      status: githubStatus.status,
      lastSyncAt: githubStatus.lastSyncAt,
      rateLimitRemaining: githubStatus.rateLimitRemaining,
      rateLimitResetAt: githubStatus.rateLimitResetAt,
    },
    analytics: { from, to, pageViews },
    recentActivity: recentActivity.map(({ action, entityType, createdAt }) => ({
      action,
      entityType,
      createdAt,
    })),
    notifications: { unreadCount: unreadNotificationCount },
    career: {
      jobApplications: jobApplicationCount,
      upcomingInterviews: upcomingInterviewCount,
      milestones: careerMilestoneCount,
    },
    resume: {
      totalVersions: resumeCount,
      activeVersion: activeResume
        ? {
          title: activeResume.title,
          versionLabel: activeResume.versionLabel,
          updatedAt: activeResume.updatedAt,
        }
        : null,
    },
  });
}

module.exports = { getLastThirtyUtcDays, getSummary };
