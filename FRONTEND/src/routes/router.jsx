import { lazy, Suspense } from 'react'
import { createBrowserRouter, Navigate } from 'react-router-dom'
import PublicLayout from '../layouts/PublicLayout.jsx'
import AdminLayout from '../layouts/AdminLayout.jsx'
import { Spinner } from '../components/ui/UI.jsx'
import ProtectedRoute from './ProtectedRoute.jsx'
import RoleRoute from './RoleRoute.jsx'
import TrackingLayout from '../layouts/TrackingLayout.jsx'

const LanguagePage = lazy(() => import('../pages/LanguagePage.jsx'))
const WelcomePage = lazy(() => import('../pages/WelcomePage.jsx'))
const PortfolioPage = lazy(() => import('../pages/PortfolioPage.jsx'))
const PublicPortfolioSectionPage = lazy(() => import('../pages/PublicPortfolioSectionPage.jsx'))
const ProjectsPage = lazy(() => import('../pages/ProjectsPage.jsx'))
const ProjectDetailPage = lazy(() => import('../pages/ProjectDetailPage.jsx'))
const BlogListPage = lazy(() => import('../pages/BlogPage.jsx').then((module) => ({ default: module.BlogListPage })))
const BlogDetailPage = lazy(() => import('../pages/BlogPage.jsx').then((module) => ({ default: module.BlogDetailPage })))
const NotFoundPage = lazy(() => import('../pages/NotFoundPage.jsx'))
const LoginPage = lazy(() => import('../pages/admin/LoginPage.jsx'))
const ForgotPasswordPage = lazy(() => import('../pages/admin/ForgotPasswordPage.jsx'))
const { ResetPasswordPage, ChangePasswordPage } = {
  ResetPasswordPage: lazy(() => import('../pages/admin/PasswordPage.jsx').then((module) => ({ default: module.ResetPasswordPage }))),
  ChangePasswordPage: lazy(() => import('../pages/admin/PasswordPage.jsx').then((module) => ({ default: module.ChangePasswordPage }))),
}
const DashboardPage = lazy(() => import('../pages/admin/DashboardPage.jsx'))
const PortfolioBuilderPage = lazy(() => import('../pages/admin/PortfolioBuilderPage.jsx'))
const ComingSoonPage = lazy(() => import('../pages/admin/ComingSoonPage.jsx'))
const AdminsPage = lazy(() => import('../pages/admin/AdminsPage.jsx'))
const AdminProfilePage = lazy(() => import('../pages/admin/AdminProfilePage.jsx'))
const AdminSkillsPage = lazy(() => import('../pages/admin/AdminSkillsPage.jsx'))
const AdminSettingsPage = lazy(() => import('../pages/admin/AdminSettingsPage.jsx'))
const AdminTranslationsPage = lazy(() => import('../pages/admin/AdminTranslationsPage.jsx'))
const AdminEducationPage = lazy(() => import('../pages/admin/AdminEducationPage.jsx'))
const AdminCertificatesPage = lazy(() => import('../pages/admin/AdminCertificatesPage.jsx'))
const AdminAchievementsPage = lazy(() => import('../pages/admin/AdminAchievementsPage.jsx'))
const AdminCareerPage = lazy(() => import('../pages/admin/AdminCareerPage.jsx'))
const AdminExperiencePage = lazy(() => import('../pages/admin/AdminExperiencePage.jsx'))
const CareerGuidancePage = lazy(() => import('../pages/CareerGuidancePage.jsx'))
const AdminNotificationsPage = lazy(() => import('../pages/admin/AdminNotificationsPage.jsx'))
const AdminAIKnowledgePage = lazy(() => import('../pages/admin/AdminAIKnowledgePage.jsx'))
const AdminAIToolsPage = lazy(() => import('../pages/admin/AdminAIToolsPage.jsx'))
const AdminAnalyticsPage = lazy(() => import('../pages/admin/AdminAnalyticsPage.jsx'))
const AdminHistoryPage = lazy(() => import('../pages/admin/AdminHistoryPage.jsx'))
const AdminActivityLogsPage = lazy(() => import('../pages/admin/AdminActivityLogsPage.jsx'))
const AdminInboxPage = lazy(() => import('../pages/admin/AdminInboxPage.jsx'))
const ResumePage = lazy(() => import('../pages/ResumePage.jsx'))
const AdminResumePage = lazy(() => import('../pages/admin/AdminResumePage.jsx'))
const AdminResumeCareerPage = lazy(() => import('../pages/admin/AdminResumeCareerPage.jsx'))
const AdminBlogPage = lazy(() => import('../pages/admin/AdminBlogPage.jsx'))
const AdminProjectsPage = lazy(() => import('../pages/admin/AdminProjectsPage.jsx'))
const AdminProjectFormPage = lazy(() => import('../pages/admin/AdminProjectFormPage.jsx'))
const ConnectedAccountsPage = lazy(() => import('../pages/admin/ConnectedAccountsPage.jsx'))
const LinkedInManagerPage = lazy(() => import('../pages/admin/ConnectedAccountsPage.jsx').then((module) => ({ default: module.LinkedInManagerPage })))
const GitHubManagerPage = lazy(() => import('../pages/admin/GitHubManagerPage.jsx'))
const SecurityPage = lazy(() => import('../pages/admin/SecurityPage.jsx'))

function withSuspense(element) {
  return (
    <Suspense fallback={<div className="grid min-h-[50vh] place-items-center" aria-live="polite"><Spinner size={28} /></div>}>
      {element}
    </Suspense>
  )
}

const TerminalPage = lazy(() => import('../pages/TerminalPage.jsx'))

export const router = createBrowserRouter([
  {
    element: <TrackingLayout />,
    children: [
      {
        element: <PublicLayout />,
        children: [
          { path: '/language', element: withSuspense(<LanguagePage />) },
          { path: '/', element: withSuspense(<PortfolioPage />) },
          { path: '/welcome', element: withSuspense(<WelcomePage />) },
          { path: '/portfolio', element: withSuspense(<PortfolioPage />) },
          { path: '/about', element: withSuspense(<PublicPortfolioSectionPage section="about" />) },
          { path: '/skills', element: withSuspense(<PublicPortfolioSectionPage section="skills" />) },
          { path: '/career', element: withSuspense(<PublicPortfolioSectionPage section="career" />) },
          { path: '/education', element: withSuspense(<PublicPortfolioSectionPage section="education" />) },
          { path: '/certificates', element: withSuspense(<PublicPortfolioSectionPage section="certificates" />) },
          { path: '/achievements', element: withSuspense(<PublicPortfolioSectionPage section="achievements" />) },
          { path: '/contact', element: withSuspense(<PublicPortfolioSectionPage section="contact" />) },
          { path: '/projects', element: withSuspense(<ProjectsPage />) },
          { path: '/projects/:slug', element: withSuspense(<ProjectDetailPage />) },
          { path: '/blog', element: withSuspense(<BlogListPage />) },
          { path: '/blog/:slug', element: withSuspense(<BlogDetailPage />) },
          { path: '/resume', element: withSuspense(<ResumePage />) },
          { path: '/terminal', element: withSuspense(<TerminalPage />) },
          { path: '/career-guidance', element: withSuspense(<CareerGuidancePage />) },
          { path: '*', element: withSuspense(<NotFoundPage />) },
        ],
      },
    ],
  },
  { path: '/admin/login', element: withSuspense(<LoginPage />) },
  { path: '/admin/forgot-password', element: withSuspense(<ForgotPasswordPage />) },
  { path: '/admin/reset-password', element: withSuspense(<ResetPasswordPage />) },
  {
    path: '/admin',
    element: <ProtectedRoute />,
    children: [
      { path: 'change-password', element: withSuspense(<ChangePasswordPage />) },
      {
        element: <AdminLayout />,
        children: [
          { path: 'dashboard', element: withSuspense(<DashboardPage />) },
          { path: 'portfolio-builder', element: withSuspense(<PortfolioBuilderPage />) },
          { path: 'profile', element: withSuspense(<AdminProfilePage />) },
          { path: 'connected-accounts', element: withSuspense(<ConnectedAccountsPage />) },
          { path: 'linkedin', element: withSuspense(<LinkedInManagerPage />) },
          { path: 'github', element: withSuspense(<GitHubManagerPage />) },
          { path: 'security', element: withSuspense(<SecurityPage />) },
          { path: 'skills', element: withSuspense(<AdminSkillsPage />) },
          { path: 'settings', element: withSuspense(<AdminSettingsPage />) },
          { path: 'translations', element: withSuspense(<AdminTranslationsPage />) },
          { path: 'projects', element: withSuspense(<AdminProjectsPage />) },
          { path: 'projects/new', element: withSuspense(<AdminProjectFormPage />) },
          { path: 'projects/:id', element: withSuspense(<AdminProjectFormPage />) },
          { path: 'education', element: withSuspense(<AdminEducationPage />) },
          { path: 'certificates', element: withSuspense(<AdminCertificatesPage />) },
          { path: 'achievements', element: withSuspense(<AdminAchievementsPage />) },
          { path: 'career', element: withSuspense(<AdminCareerPage />) },
          { path: 'experience', element: withSuspense(<AdminExperiencePage />) },
          { path: 'resume', element: withSuspense(<AdminResumePage />) },
          { path: 'resume-career', element: withSuspense(<AdminResumeCareerPage />) },
          { path: 'blog', element: withSuspense(<AdminBlogPage />) },
          { path: 'messages', element: withSuspense(<AdminInboxPage />) },
          { path: 'notifications', element: withSuspense(<AdminNotificationsPage />) },
          { path: 'ai/knowledge', element: withSuspense(<AdminAIKnowledgePage />) },
          { path: 'ai-tools', element: withSuspense(<AdminAIToolsPage />) },
          { path: 'analytics', element: withSuspense(<AdminAnalyticsPage />) },
          { path: 'history', element: withSuspense(<AdminHistoryPage />) },
          { path: 'activity-logs', element: withSuspense(<AdminActivityLogsPage />) },
          { path: 'super-admin', element: <RoleRoute><Suspense fallback={<div className="grid min-h-[50vh] place-items-center"><Spinner /></div>}><AdminsPage /></Suspense></RoleRoute> },
          { path: 'admins', element: <Navigate to="/admin/super-admin" replace /> },
          { path: '*', element: withSuspense(<ComingSoonPage />) },
        ],
      },
    ],
  },
])
