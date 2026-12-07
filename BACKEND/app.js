const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const compression = require('compression');
const cookieParser = require('cookie-parser');
const mongoSanitize = require('express-mongo-sanitize');
const hpp = require('hpp');
const pinoHttp = require('pino-http');
const mongoose = require('mongoose');
mongoose.set('strictQuery', true);

const env = require('./config/env');
const globalRateLimiter = require('./middleware/globalRateLimiter');
const healthRoutes = require('./routes/healthRoutes');
const authRoutes = require('./routes/authRoutes');
const adminRoutes = require('./routes/adminRoutes');
const profileRoutes = require('./routes/profileRoutes');
const settingsRoutes = require('./routes/settingsRoutes');
const translationRoutes = require('./routes/translationRoutes');
const skillRoutes = require('./routes/skillRoutes');
const projectRoutes = require('./routes/projectRoutes');
const uploadRoutes = require('./routes/uploadRoutes');
const githubRoutes = require('./routes/githubRoutes');
const connectedAccountRoutes = require('./routes/connectedAccountRoutes');
const educationRoutes = require('./routes/educationRoutes');
const certificateRoutes = require('./routes/certificateRoutes');
const achievementRoutes = require('./routes/achievementRoutes');
const careerRoutes = require('./routes/careerRoutes');
const experienceRoutes = require('./routes/experienceRoutes');
const resumeRoutes = require('./routes/resumeRoutes');
const blogRoutes = require('./routes/blogRoutes');
const contactRoutes = require('./routes/contactRoutes');
const adminMessageRoutes = require('./routes/adminMessageRoutes');
const adminNotificationRoutes = require('./routes/adminNotificationRoutes');
const aiRoutes = require('./routes/aiRoutes');
const analyticsRoutes = require('./routes/analyticsRoutes');
const adminAnalyticsRoutes = require('./routes/adminAnalyticsRoutes');
const contentVersionRoutes = require('./routes/contentVersionRoutes');
const activityLogRoutes = require('./routes/activityLogRoutes');
const swaggerUi = require('swagger-ui-express');
const openapi = require('../docs/openapi');
const notFound = require('./middleware/notFound');
const errorHandler = require('./middleware/errorHandler');
const { rejectClientWorkspaceSelectors } = require('./middleware/workspaceContext');
const testimonialRoutes = require('./routes/testimonialRoutes');
const serviceRoutes = require('./routes/serviceRoutes');
const customSectionRoutes = require('./routes/customSectionRoutes');
const linkedinRoutes = require('./routes/linkedinRoutes');
const jobApplicationRoutes = require('./routes/jobApplicationRoutes');
const publishingRoutes = require('./routes/publishingRoutes');
const discoveryRoutes = require('./routes/discoveryRoutes');
const dashboardRoutes = require('./routes/dashboardRoutes');
const workspaceAdminRoutes = require('./routes/workspaceAdminRoutes');
const workspaceRoutes = require('./routes/workspaceRoutes');
const workspaceProfileRoutes = require('./routes/workspaceProfileRoutes');
const workspaceContentRoutes = require('./routes/workspaceContentRoutes');
const workspaceResumeRoutes = require('./routes/workspaceResumeRoutes');
const workspaceUploadRoutes = require('./routes/workspaceUploadRoutes');
const workspaceGithubRoutes = require('./routes/workspaceGithubRoutes');
const workspacePortfolioRoutes = require('./routes/workspacePortfolioRoutes');
const workspaceDashboardRoutes = require('./routes/workspaceDashboardRoutes');
const workspaceContactRoutes = require('./routes/workspaceContactRoutes');
const authenticate = require('./middleware/authenticate');
const authorize = require('./middleware/authorize');
const requirePasswordChange = require('./middleware/requirePasswordChange');

const app = express();

app.set('trust proxy', 1);
app.use(helmet());
app.use(cors({
  origin(origin, callback) {
    if (!origin) {
      return callback(null, false);
    }

    if (env.corsOrigins.includes(origin)) {
      return callback(null, origin);
    }

    return callback(new Error('Origin is not allowed by CORS'));
  },
  credentials: true,
}));
app.use(globalRateLimiter);
app.use(compression());
app.use(express.json({ limit: '100kb' }));
app.use(cookieParser());
app.use(mongoSanitize({ allowDots: true }));
app.use(hpp());
app.use(rejectClientWorkspaceSelectors);
app.use(pinoHttp({
  enabled: env.nodeEnv !== 'test',
  serializers: {
    req(req) {
      return {
        id: req.id,
        method: req.method,
        path: req.url.split('?')[0],
        remoteAddress: req.remoteAddress,
      };
    },
    res(res) {
      return { statusCode: res.statusCode };
    },
  },
}));
app.use('/api', healthRoutes);
app.use('/api/auth', authRoutes);
app.use('/api/admin', authenticate, requirePasswordChange, authorize('admin', 'superadmin'));
app.use('/api/admin/workspaces', workspaceAdminRoutes);
app.use('/api/admin/admins', adminRoutes);
app.use('/api/workspace/content', workspaceContentRoutes);
app.use('/api/workspace/resumes', workspaceResumeRoutes);
app.use('/api/workspace/uploads', workspaceUploadRoutes);
app.use('/api/workspace/github', workspaceGithubRoutes);
app.use('/api/workspace/dashboard', workspaceDashboardRoutes);
app.use('/api/workspace/contact-messages', workspaceContactRoutes);
app.use('/api/workspace', workspaceProfileRoutes);
app.use('/api/workspace', workspaceRoutes);
app.use('/api/portfolios', workspacePortfolioRoutes);
app.use('/api/profile', profileRoutes.publicRouter);
app.use('/api/admin/profile', profileRoutes.adminRouter);
app.use('/api/settings', settingsRoutes.publicRouter);
app.use('/api/admin/settings', settingsRoutes.adminRouter);
app.use('/api/translations', translationRoutes.publicRouter);
app.use('/api/admin/translations', translationRoutes.adminRouter);
app.use('/api/skills', skillRoutes.publicRouter);
app.use('/api/admin/skills', skillRoutes.adminRouter);
app.use('/api/projects', projectRoutes.publicRouter);
app.use('/api/admin/projects', projectRoutes.adminRouter);
app.use('/api/admin/uploads', uploadRoutes);
app.use('/api/github', githubRoutes.publicRouter);
app.use('/api/admin/github', githubRoutes.adminRouter);
app.use('/api/connected-accounts', connectedAccountRoutes.publicRouter);
app.use('/api/admin/connected-accounts', connectedAccountRoutes.adminRouter);
app.use('/api/education', educationRoutes.publicRouter);
app.use('/api/admin/education', educationRoutes.adminRouter);
app.use('/api/certificates', certificateRoutes.publicRouter);
app.use('/api/admin/certificates', certificateRoutes.adminRouter);
app.use('/api/achievements', achievementRoutes.publicRouter);
app.use('/api/admin/achievements', achievementRoutes.adminRouter);
app.use('/api/career', careerRoutes.publicRouter);
app.use('/api/admin/career', careerRoutes.adminRouter);
app.use('/api/experience', experienceRoutes.publicRouter);
app.use('/api/admin/experience', experienceRoutes.adminRouter);
app.use('/api/resume', resumeRoutes.publicRouter);
app.use('/api/admin/resumes', resumeRoutes.adminRouter);
app.use('/api/blogs', blogRoutes.publicRouter);
app.use('/api/admin/blogs', blogRoutes.adminRouter);
app.use('/api/contact', contactRoutes);
app.use('/api/admin/messages', adminMessageRoutes);
app.use('/api/admin/notifications', adminNotificationRoutes);
app.use('/api/ai', aiRoutes.publicRouter);
app.use('/api/admin/ai', aiRoutes.adminRouter);
app.use('/api/analytics', analyticsRoutes.publicRouter);
if (env.enableSwagger) {
  app.use('/api/docs', swaggerUi.serve, swaggerUi.setup(openapi));
}
app.use('/api/admin/analytics', adminAnalyticsRoutes);
app.use('/api/admin/dashboard', dashboardRoutes);
app.use('/api/admin/content-versions', contentVersionRoutes);
app.use('/api/admin/activity-logs', activityLogRoutes);
app.use('/api/testimonials', testimonialRoutes.publicRouter);
app.use('/api/admin/testimonials', testimonialRoutes.adminRouter);
app.use('/api/services', serviceRoutes.publicRouter);
app.use('/api/admin/services', serviceRoutes.adminRouter);
app.use('/api/sections', customSectionRoutes.publicRouter);
app.use('/api/admin/sections', customSectionRoutes.adminRouter);
app.use('/api/admin/linkedin', linkedinRoutes);
app.use('/api/admin/job-applications', jobApplicationRoutes);
app.use('/', publishingRoutes);
app.use('/api/discovery', discoveryRoutes.publicRouter);
app.use('/api/admin/discovery-reports', discoveryRoutes.adminRouter);
app.use(notFound);
app.use(errorHandler);

module.exports = app;
