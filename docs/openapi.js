const endpoints = [
  ['GET', '/health', 'Health and database status', 'Health', 'public'],
  ['POST', '/auth/login', 'Log in an admin', 'Authentication', 'public'],
  ['POST', '/auth/refresh', 'Rotate the refresh token', 'Authentication', 'cookie'],
  ['POST', '/auth/logout', 'Log out and revoke the refresh token', 'Authentication', 'public'],
  ['GET', '/auth/me', 'Get the authenticated admin', 'Authentication', 'bearer'],
  ['PATCH', '/auth/change-password', 'Change the authenticated admin password', 'Authentication', 'bearer'],
  ['POST', '/auth/forgot-password', 'Request a password reset', 'Authentication', 'public'],
  ['POST', '/auth/reset-password', 'Reset a password with a reset token', 'Authentication', 'public'],
  ['POST', '/admin/admins', 'Create an admin', 'Admin accounts', 'superadmin'],
  ['PATCH', '/admin/admins/:id/status', 'Change admin account status', 'Admin accounts', 'superadmin'],
  ['POST', '/admin/workspaces', 'Provision a workspace owner account', 'Workspaces', 'superadmin'],
  ['GET', '/workspace', 'Get the authenticated owner workspace metadata', 'Workspaces', 'workspace-owner'],
  ['GET', '/workspace/:id', 'Get workspace metadata when owned by the authenticated account', 'Workspaces', 'workspace-owner'],
  ['GET', '/workspace/profile', 'Get the authenticated workspace profile', 'Workspaces', 'workspace-owner'],
  ['GET', '/workspace/portfolio/preview', 'Preview all own workspace content including drafts', 'Workspace portfolio', 'workspace-owner'],
  ['PUT', '/workspace/profile', 'Create or update the authenticated workspace profile', 'Workspaces', 'workspace-owner'],
  ['DELETE', '/workspace/profile', 'Delete the authenticated workspace profile', 'Workspaces', 'workspace-owner'],
  ['DELETE', '/workspace/profile/photo', 'Remove the authenticated workspace profile photo', 'Workspaces', 'workspace-owner'],
  ['PUT', '/workspace/slug', 'Set the authenticated workspace public slug', 'Workspaces', 'workspace-owner'],
  ['GET', '/workspace/settings', 'Get the authenticated workspace settings', 'Workspaces', 'workspace-owner'],
  ['PUT', '/workspace/settings', 'Create or update the authenticated workspace settings', 'Workspaces', 'workspace-owner'],
  ['DELETE', '/workspace/settings', 'Delete the authenticated workspace settings', 'Workspaces', 'workspace-owner'],
  ['PATCH', '/workspace/publication', 'Publish or unpublish the authenticated workspace', 'Workspaces', 'workspace-owner'],
  ['GET', '/workspace/dashboard', 'Get the authenticated workspace dashboard summary', 'Workspace dashboard', 'workspace-owner'],
  ['GET', '/workspace/contact-messages', 'List own portfolio contact submissions', 'Workspace contact', 'workspace-owner'],
  ['GET', '/workspace/contact-messages/:id', 'Get an own portfolio contact submission', 'Workspace contact', 'workspace-owner'],
  ['PATCH', '/workspace/contact-messages/:id/status', 'Update an own contact submission status', 'Workspace contact', 'workspace-owner'],
  ['POST', '/workspace/contact-messages/:id/reply', 'Reply to an own contact submission', 'Workspace contact', 'workspace-owner'],
  ['DELETE', '/workspace/contact-messages/:id', 'Delete an own contact submission', 'Workspace contact', 'workspace-owner'],
  ['GET', '/workspace/content/projects', 'List own workspace projects', 'Workspace content', 'workspace-owner'],
  ['POST', '/workspace/content/projects', 'Create a private draft workspace project', 'Workspace content', 'workspace-owner'],
  ['PUT', '/workspace/content/projects/reorder', 'Reorder own workspace projects', 'Workspace content', 'workspace-owner'],
  ['GET', '/workspace/content/projects/:id', 'Get an own workspace project', 'Workspace content', 'workspace-owner'],
  ['PATCH', '/workspace/content/projects/:id', 'Update an own workspace project', 'Workspace content', 'workspace-owner'],
  ['DELETE', '/workspace/content/projects/:id', 'Delete an own workspace project', 'Workspace content', 'workspace-owner'],
  ['PATCH', '/workspace/content/projects/:id/visibility', 'Change workspace project visibility', 'Workspace content', 'workspace-owner'],
  ['PATCH', '/workspace/content/projects/:id/publication', 'Publish or draft an own workspace project', 'Workspace content', 'workspace-owner'],
  ['GET', '/workspace/content/skills', 'List own workspace skills', 'Workspace content', 'workspace-owner'],
  ['POST', '/workspace/content/skills', 'Create a private workspace skill', 'Workspace content', 'workspace-owner'],
  ['PUT', '/workspace/content/skills/reorder', 'Reorder own workspace skills', 'Workspace content', 'workspace-owner'],
  ['GET', '/workspace/content/skills/:id', 'Get an own workspace skill', 'Workspace content', 'workspace-owner'],
  ['PATCH', '/workspace/content/skills/:id', 'Update an own workspace skill', 'Workspace content', 'workspace-owner'],
  ['DELETE', '/workspace/content/skills/:id', 'Delete an own workspace skill', 'Workspace content', 'workspace-owner'],
  ['PATCH', '/workspace/content/skills/:id/visibility', 'Change workspace skill visibility', 'Workspace content', 'workspace-owner'],
  ['GET', '/workspace/content/education', 'List own workspace education', 'Workspace content', 'workspace-owner'],
  ['POST', '/workspace/content/education', 'Create a private workspace education entry', 'Workspace content', 'workspace-owner'],
  ['PUT', '/workspace/content/education/reorder', 'Reorder own workspace education', 'Workspace content', 'workspace-owner'],
  ['GET', '/workspace/content/education/:id', 'Get an own workspace education entry', 'Workspace content', 'workspace-owner'],
  ['PATCH', '/workspace/content/education/:id', 'Update an own workspace education entry', 'Workspace content', 'workspace-owner'],
  ['DELETE', '/workspace/content/education/:id', 'Delete an own workspace education entry', 'Workspace content', 'workspace-owner'],
  ['PATCH', '/workspace/content/education/:id/visibility', 'Change workspace education visibility', 'Workspace content', 'workspace-owner'],
  ['GET', '/workspace/content/experience', 'List own workspace experience', 'Workspace content', 'workspace-owner'],
  ['POST', '/workspace/content/experience', 'Create a private workspace experience entry', 'Workspace content', 'workspace-owner'],
  ['PUT', '/workspace/content/experience/reorder', 'Reorder own workspace experience', 'Workspace content', 'workspace-owner'],
  ['GET', '/workspace/content/experience/:id', 'Get an own workspace experience entry', 'Workspace content', 'workspace-owner'],
  ['PATCH', '/workspace/content/experience/:id', 'Update an own workspace experience entry', 'Workspace content', 'workspace-owner'],
  ['DELETE', '/workspace/content/experience/:id', 'Delete an own workspace experience entry', 'Workspace content', 'workspace-owner'],
  ['PATCH', '/workspace/content/experience/:id/visibility', 'Change workspace experience visibility', 'Workspace content', 'workspace-owner'],
  ['GET', '/workspace/content/certificates', 'List own workspace certificates', 'Workspace content', 'workspace-owner'],
  ['POST', '/workspace/content/certificates', 'Create a private workspace certificate', 'Workspace content', 'workspace-owner'],
  ['PUT', '/workspace/content/certificates/reorder', 'Reorder own workspace certificates', 'Workspace content', 'workspace-owner'],
  ['GET', '/workspace/content/certificates/:id', 'Get an own workspace certificate', 'Workspace content', 'workspace-owner'],
  ['PATCH', '/workspace/content/certificates/:id', 'Update an own workspace certificate', 'Workspace content', 'workspace-owner'],
  ['DELETE', '/workspace/content/certificates/:id', 'Delete an own workspace certificate', 'Workspace content', 'workspace-owner'],
  ['PATCH', '/workspace/content/certificates/:id/visibility', 'Change workspace certificate visibility', 'Workspace content', 'workspace-owner'],
  ['GET', '/workspace/content/achievements', 'List own workspace achievements', 'Workspace content', 'workspace-owner'],
  ['POST', '/workspace/content/achievements', 'Create a private workspace achievement', 'Workspace content', 'workspace-owner'],
  ['PUT', '/workspace/content/achievements/reorder', 'Reorder own workspace achievements', 'Workspace content', 'workspace-owner'],
  ['GET', '/workspace/content/achievements/:id', 'Get an own workspace achievement', 'Workspace content', 'workspace-owner'],
  ['PATCH', '/workspace/content/achievements/:id', 'Update an own workspace achievement', 'Workspace content', 'workspace-owner'],
  ['DELETE', '/workspace/content/achievements/:id', 'Delete an own workspace achievement', 'Workspace content', 'workspace-owner'],
  ['PATCH', '/workspace/content/achievements/:id/visibility', 'Change workspace achievement visibility', 'Workspace content', 'workspace-owner'],
  ['GET', '/workspace/content/social-accounts', 'List own workspace social accounts', 'Workspace content', 'workspace-owner'],
  ['POST', '/workspace/content/social-accounts', 'Create a private manual social account link', 'Workspace content', 'workspace-owner'],
  ['PUT', '/workspace/content/social-accounts/reorder', 'Reorder own workspace social accounts', 'Workspace content', 'workspace-owner'],
  ['GET', '/workspace/content/social-accounts/:id', 'Get an own workspace social account', 'Workspace content', 'workspace-owner'],
  ['PATCH', '/workspace/content/social-accounts/:id', 'Update an own workspace social account', 'Workspace content', 'workspace-owner'],
  ['DELETE', '/workspace/content/social-accounts/:id', 'Delete an own workspace social account', 'Workspace content', 'workspace-owner'],
  ['PATCH', '/workspace/content/social-accounts/:id/visibility', 'Change workspace social account visibility', 'Workspace content', 'workspace-owner'],
  ['GET', '/workspace/resumes', 'List own workspace resume versions', 'Workspace resumes', 'workspace-owner'],
  ['POST', '/workspace/resumes', 'Create a private workspace resume version', 'Workspace resumes', 'workspace-owner'],
  ['GET', '/workspace/resumes/:id', 'Get an own workspace resume version', 'Workspace resumes', 'workspace-owner'],
  ['PATCH', '/workspace/resumes/:id', 'Update an own workspace resume version', 'Workspace resumes', 'workspace-owner'],
  ['DELETE', '/workspace/resumes/:id', 'Delete an inactive workspace resume version', 'Workspace resumes', 'workspace-owner'],
  ['PATCH', '/workspace/resumes/:id/activate', 'Activate an own workspace resume version', 'Workspace resumes', 'workspace-owner'],
  ['PATCH', '/workspace/resumes/:id/visibility', 'Change workspace resume public visibility', 'Workspace resumes', 'workspace-owner'],
  ['GET', '/workspace/uploads', 'List own private workspace assets', 'Workspace uploads', 'workspace-owner'],
  ['POST', '/workspace/uploads', 'Upload a private workspace asset', 'Workspace uploads', 'workspace-owner', 'multipart'],
  ['GET', '/workspace/uploads/:id', 'Get own workspace asset metadata', 'Workspace uploads', 'workspace-owner'],
  ['GET', '/workspace/uploads/:id/download', 'Get a short-lived workspace asset URL', 'Workspace uploads', 'workspace-owner'],
  ['DELETE', '/workspace/uploads/:id', 'Delete an unreferenced own workspace asset', 'Workspace uploads', 'workspace-owner'],
  ['GET', '/workspace/github/connection', 'Get own manual GitHub link status', 'Workspace GitHub', 'workspace-owner'],
  ['PUT', '/workspace/github/connection', 'Link a public GitHub username', 'Workspace GitHub', 'workspace-owner'],
  ['DELETE', '/workspace/github/connection', 'Remove own GitHub link', 'Workspace GitHub', 'workspace-owner'],
  ['GET', '/workspace/github/repos', 'List repositories for own linked GitHub username', 'Workspace GitHub', 'workspace-owner'],
  ['POST', '/workspace/github/repos/:name/import', 'Import a repository as a private draft project', 'Workspace GitHub', 'workspace-owner'],
  ['GET', '/portfolios/:slug', 'Get an explicitly published public workspace portfolio by slug', 'Workspace portfolio', 'public'],
  ['POST', '/portfolios/:slug/contact', 'Submit a rate-limited message to a published portfolio', 'Workspace contact', 'public'],
  ['GET', '/profile', 'Get the public profile', 'Profile', 'public'],
  ['GET', '/skills', 'List visible skills', 'Skills', 'public'],
  ['GET', '/settings/public', 'Get safe public settings', 'Settings', 'public'],
  ['GET', '/translations/:lang', 'Get translations for a language', 'Translations', 'public'],
  ['GET', '/admin/profile', 'Get the admin profile', 'Profile', 'admin'],
  ['PUT', '/admin/profile', 'Create or update the profile', 'Profile', 'admin'],
  ['GET', '/admin/settings', 'Get admin settings', 'Settings', 'admin'],
  ['PUT', '/admin/settings', 'Create or update settings', 'Settings', 'admin'],
  ['GET', '/admin/skills', 'List all skills', 'Skills', 'admin'],
  ['GET', '/admin/skills/:id', 'Get a skill', 'Skills', 'admin'],
  ['POST', '/admin/skills', 'Create a skill', 'Skills', 'admin'],
  ['PATCH', '/admin/skills/reorder', 'Reorder skills', 'Skills', 'admin'],
  ['PATCH', '/admin/skills/:id/visibility', 'Change skill visibility', 'Skills', 'admin'],
  ['PATCH', '/admin/skills/:id', 'Update a skill', 'Skills', 'admin'],
  ['DELETE', '/admin/skills/:id', 'Delete a skill', 'Skills', 'admin'],
  ['GET', '/admin/translations/:lang', 'Get admin translations', 'Translations', 'admin'],
  ['PUT', '/admin/translations/:lang', 'Merge translation entries', 'Translations', 'admin'],
  ['POST', '/admin/uploads', 'Upload an image or PDF', 'Uploads', 'admin', 'multipart'],
  ['DELETE', '/admin/uploads', 'Delete an uploaded asset', 'Uploads', 'admin'],
  ['GET', '/projects', 'List visible projects', 'Projects', 'public'],
  ['GET', '/projects/:slug', 'Get a project by slug', 'Projects', 'public'],
  ['GET', '/admin/projects', 'List all projects', 'Projects', 'admin'],
  ['GET', '/admin/projects/:id', 'Get an admin project', 'Projects', 'admin'],
  ['POST', '/admin/projects', 'Create a project', 'Projects', 'admin'],
  ['PATCH', '/admin/projects/reorder', 'Reorder projects', 'Projects', 'admin'],
  ['PATCH', '/admin/projects/:id/visibility', 'Change project visibility', 'Projects', 'admin'],
  ['PATCH', '/admin/projects/:id/publication', 'Publish or unpublish a project', 'Projects', 'admin'],
  ['PATCH', '/admin/projects/:id', 'Update a project', 'Projects', 'admin'],
  ['DELETE', '/admin/projects/:id', 'Delete a project', 'Projects', 'admin'],
  ['GET', '/github/repos', 'List GitHub repositories', 'GitHub', 'public'],
  ['GET', '/github/profile', 'Get the GitHub profile', 'GitHub', 'public'],
  ['GET', '/github/repos/:owner/:repo/readme-preview', 'Get a bounded README preview', 'GitHub', 'public'],
  ['GET', '/connected-accounts', 'List approved public connected-account links', 'Connected accounts', 'public'],
  ['GET', '/admin/connected-accounts', 'List manually linked accounts', 'Connected accounts', 'admin'],
  ['POST', '/admin/connected-accounts', 'Add a private manual account link', 'Connected accounts', 'admin'],
  ['GET', '/admin/connected-accounts/:id', 'Get a connected-account link', 'Connected accounts', 'admin'],
  ['PATCH', '/admin/connected-accounts/reorder', 'Reorder connected-account links', 'Connected accounts', 'admin'],
  ['PATCH', '/admin/connected-accounts/:id/visibility', 'Change connected-account visibility', 'Connected accounts', 'admin'],
  ['PATCH', '/admin/connected-accounts/:id', 'Update a connected-account link', 'Connected accounts', 'admin'],
  ['DELETE', '/admin/connected-accounts/:id', 'Remove a connected-account link', 'Connected accounts', 'admin'],
  ['GET', '/admin/github/connection', 'Get GitHub connection status', 'GitHub', 'admin'],
  ['PUT', '/admin/github/connection', 'Configure the server-side GitHub username', 'GitHub', 'admin'],
  ['GET', '/admin/github/repos', 'List repositories for selection', 'GitHub', 'admin'],
  ['PUT', '/admin/github/repos/selection', 'Select repositories for the portfolio', 'GitHub', 'admin'],
  ['POST', '/admin/github/refresh', 'Manually refresh GitHub repositories', 'GitHub', 'admin'],
  ['POST', '/admin/github/repos/:name/import', 'Import a repository as a project', 'GitHub', 'admin'],
  ['GET', '/education', 'List visible education entries', 'Education', 'public'],
  ['GET', '/admin/education', 'List all education entries', 'Education', 'admin'],
  ['GET', '/admin/education/:id', 'Get an education entry', 'Education', 'admin'],
  ['POST', '/admin/education', 'Create an education entry', 'Education', 'admin'],
  ['PATCH', '/admin/education/reorder', 'Reorder education entries', 'Education', 'admin'],
  ['PATCH', '/admin/education/:id/visibility', 'Change education visibility', 'Education', 'admin'],
  ['PATCH', '/admin/education/:id', 'Update an education entry', 'Education', 'admin'],
  ['DELETE', '/admin/education/:id', 'Delete an education entry', 'Education', 'admin'],
  ['GET', '/certificates', 'List visible certificates', 'Certificates', 'public'],
  ['GET', '/admin/certificates', 'List all certificates', 'Certificates', 'admin'],
  ['GET', '/admin/certificates/:id', 'Get a certificate', 'Certificates', 'admin'],
  ['POST', '/admin/certificates', 'Create a certificate', 'Certificates', 'admin'],
  ['PATCH', '/admin/certificates/reorder', 'Reorder certificates', 'Certificates', 'admin'],
  ['PATCH', '/admin/certificates/:id/visibility', 'Change certificate visibility', 'Certificates', 'admin'],
  ['PATCH', '/admin/certificates/:id', 'Update a certificate', 'Certificates', 'admin'],
  ['DELETE', '/admin/certificates/:id', 'Delete a certificate', 'Certificates', 'admin'],
  ['GET', '/achievements', 'List visible achievements', 'Achievements', 'public'],
  ['GET', '/admin/achievements', 'List all achievements', 'Achievements', 'admin'],
  ['GET', '/admin/achievements/:id', 'Get an achievement', 'Achievements', 'admin'],
  ['POST', '/admin/achievements', 'Create an achievement', 'Achievements', 'admin'],
  ['PATCH', '/admin/achievements/reorder', 'Reorder achievements', 'Achievements', 'admin'],
  ['PATCH', '/admin/achievements/:id/visibility', 'Change achievement visibility', 'Achievements', 'admin'],
  ['PATCH', '/admin/achievements/:id', 'Update an achievement', 'Achievements', 'admin'],
  ['DELETE', '/admin/achievements/:id', 'Delete an achievement', 'Achievements', 'admin'],
  ['GET', '/career', 'List visible career milestones', 'Career', 'public'],
  ['GET', '/admin/career', 'List all career milestones', 'Career', 'admin'],
  ['GET', '/admin/career/:id', 'Get a career milestone', 'Career', 'admin'],
  ['POST', '/admin/career', 'Create a career milestone', 'Career', 'admin'],
  ['PATCH', '/admin/career/reorder', 'Reorder career milestones', 'Career', 'admin'],
  ['PATCH', '/admin/career/:id/visibility', 'Change career milestone visibility', 'Career', 'admin'],
  ['PATCH', '/admin/career/:id', 'Update a career milestone', 'Career', 'admin'],
  ['DELETE', '/admin/career/:id', 'Delete a career milestone', 'Career', 'admin'],
  ['GET', '/experience', 'List visible experience', 'Experience', 'public'],
  ['GET', '/admin/experience', 'List all experience', 'Experience', 'admin'],
  ['GET', '/admin/experience/:id', 'Get an experience entry', 'Experience', 'admin'],
  ['POST', '/admin/experience', 'Create an experience entry', 'Experience', 'admin'],
  ['PATCH', '/admin/experience/reorder', 'Reorder experience entries', 'Experience', 'admin'],
  ['PATCH', '/admin/experience/:id/visibility', 'Change experience visibility', 'Experience', 'admin'],
  ['PATCH', '/admin/experience/:id', 'Update an experience entry', 'Experience', 'admin'],
  ['DELETE', '/admin/experience/:id', 'Delete an experience entry', 'Experience', 'admin'],
  ['GET', '/resume', 'Get the active resume', 'Resume', 'public'],
  ['GET', '/resume/generate', 'Generate and download a PDF resume', 'Resume', 'public'],
  ['GET', '/admin/resumes', 'List resume versions', 'Resume', 'admin'],
  ['GET', '/admin/resumes/:id', 'Get a resume version', 'Resume', 'admin'],
  ['POST', '/admin/resumes', 'Create a resume version', 'Resume', 'admin'],
  ['PATCH', '/admin/resumes/:id/activate', 'Activate a resume version', 'Resume', 'admin'],
  ['DELETE', '/admin/resumes/:id', 'Delete an inactive resume version', 'Resume', 'admin'],
  ['GET', '/blogs', 'List published blog posts', 'Blog', 'public'],
  ['GET', '/blogs/:slug', 'Get a blog post and related posts', 'Blog', 'public'],
  ['GET', '/admin/blogs', 'List all blog posts', 'Blog', 'admin'],
  ['GET', '/admin/blogs/:id', 'Get an admin blog post', 'Blog', 'admin'],
  ['POST', '/admin/blogs', 'Create a blog post', 'Blog', 'admin'],
  ['PATCH', '/admin/blogs/:id/status', 'Publish or unpublish a blog post', 'Blog', 'admin'],
  ['PATCH', '/admin/blogs/:id', 'Update a blog post', 'Blog', 'admin'],
  ['DELETE', '/admin/blogs/:id', 'Delete a blog post', 'Blog', 'admin'],
  ['POST', '/contact', 'Submit a contact enquiry', 'Contact', 'public'],
  ['GET', '/admin/messages', 'List contact messages', 'Messages', 'admin'],
  ['GET', '/admin/messages/:id', 'Get a contact message', 'Messages', 'admin'],
  ['PATCH', '/admin/messages/:id/status', 'Change message status', 'Messages', 'admin'],
  ['POST', '/admin/messages/:id/reply', 'Reply to a contact message', 'Messages', 'admin'],
  ['GET', '/admin/notifications', 'List notifications', 'Notifications', 'admin'],
  ['GET', '/admin/notifications/unread-count', 'Get unread notification count', 'Notifications', 'admin'],
  ['PATCH', '/admin/notifications/:id/read', 'Mark a notification as read', 'Notifications', 'admin'],
  ['PATCH', '/admin/notifications/read-all', 'Mark all notifications as read', 'Notifications', 'admin'],
  ['POST', '/ai/chat', 'Ask the portfolio assistant', 'AI', 'public'],
  ['POST', '/ai/explain-project', 'Explain a project', 'AI', 'public'],
  ['POST', '/ai/career-guidance', 'Get career guidance', 'AI', 'public'],
  ['POST', '/admin/ai/draft', 'Draft content for admin review', 'AI', 'admin'],
  ['POST', '/admin/ai/operation', 'Generate one of the reusable non-persisting AI drafts', 'AI', 'admin'],
  ['GET', '/admin/ai/usage', 'Get process-local reusable AI quota usage', 'AI', 'superadmin'],
  ['GET', '/admin/ai/knowledge', 'List AI knowledge entries', 'AI', 'admin'],
  ['GET', '/admin/ai/knowledge/:id', 'Get an AI knowledge entry', 'AI', 'admin'],
  ['POST', '/admin/ai/knowledge', 'Create an AI knowledge entry', 'AI', 'admin'],
  ['PATCH', '/admin/ai/knowledge/reorder', 'Reorder AI knowledge entries', 'AI', 'admin'],
  ['PATCH', '/admin/ai/knowledge/:id/visibility', 'Change AI knowledge visibility', 'AI', 'admin'],
  ['PATCH', '/admin/ai/knowledge/:id', 'Update an AI knowledge entry', 'AI', 'admin'],
  ['DELETE', '/admin/ai/knowledge/:id', 'Delete an AI knowledge entry', 'AI', 'admin'],
  ['POST', '/analytics/track', 'Record an analytics event', 'Analytics', 'public'],
  ['GET', '/admin/analytics/summary', 'Get analytics totals and top content', 'Analytics', 'admin'],
  ['GET', '/admin/analytics/timeseries', 'Get analytics time series', 'Analytics', 'admin'],
  ['GET', '/admin/dashboard/summary', 'Get authenticated portfolio dashboard summary', 'Dashboard', 'admin'],
  ['GET', '/admin/content-versions', 'List content versions', 'Content history', 'admin'],
  ['GET', '/admin/content-versions/compare', 'Compare two content versions', 'Content history', 'admin'],
  ['GET', '/admin/content-versions/:id', 'Get a content version', 'Content history', 'admin'],
  ['POST', '/admin/content-versions/:id/restore', 'Restore a content version', 'Content history', 'admin'],
  ['GET', '/admin/activity-logs', 'List activity logs', 'Activity logs', 'admin'],
  ['GET', '/discovery/search', 'Search discoverable public portfolio content', 'Discovery', 'public'],
  ['POST', '/discovery/reports', 'Submit a content report', 'Discovery', 'public'],
  ['GET', '/admin/discovery-reports', 'List content reports', 'Discovery', 'admin'],
  ['PATCH', '/admin/discovery-reports/:id', 'Moderate a content report', 'Discovery', 'admin'],
  ['GET', '/sitemap.xml', 'Get public sitemap when enabled', 'Publishing', 'public'],
  ['GET', '/robots.txt', 'Get publishing robots policy', 'Publishing', 'public'],
  ['GET', '/admin/job-applications', 'List job applications', 'Job applications', 'admin'],
  ['POST', '/admin/job-applications', 'Create a job application', 'Job applications', 'admin'],
  ['GET', '/admin/job-applications/export.csv', 'Export safe job applications CSV', 'Job applications', 'admin'],
  ['GET', '/admin/job-applications/:id', 'Get a job application', 'Job applications', 'admin'],
  ['PATCH', '/admin/job-applications/:id/status', 'Transition a job application status', 'Job applications', 'admin'],
  ['PATCH', '/admin/job-applications/:id', 'Update a job application', 'Job applications', 'admin'],
  ['DELETE', '/admin/job-applications/:id', 'Delete a job application', 'Job applications', 'admin'],
  ['POST', '/admin/linkedin/preview-manual', 'Preview manually entered/imported LinkedIn data', 'LinkedIn', 'admin'],
  ['POST', '/admin/linkedin/import-manual', 'Import explicitly reviewed LinkedIn data', 'LinkedIn', 'admin'],
  ['GET', '/testimonials', 'List published testimonials', 'Testimonials', 'public'],
  ['GET', '/admin/testimonials', 'List all testimonials', 'Testimonials', 'admin'],
  ['GET', '/admin/testimonials/:id', 'Get a testimonial', 'Testimonials', 'admin'],
  ['POST', '/admin/testimonials', 'Create a testimonial', 'Testimonials', 'admin'],
  ['PATCH', '/admin/testimonials/reorder', 'Reorder testimonials', 'Testimonials', 'admin'],
  ['PATCH', '/admin/testimonials/:id/status', 'Publish or draft a testimonial', 'Testimonials', 'admin'],
  ['PATCH', '/admin/testimonials/:id/visibility', 'Change testimonial visibility', 'Testimonials', 'admin'],
  ['PATCH', '/admin/testimonials/:id', 'Update a testimonial', 'Testimonials', 'admin'],
  ['DELETE', '/admin/testimonials/:id', 'Delete a testimonial', 'Testimonials', 'admin'],
  ['GET', '/services', 'List published services', 'Services', 'public'],
  ['GET', '/services/:slug', 'Get a published service', 'Services', 'public'],
  ['GET', '/admin/services', 'List all services', 'Services', 'admin'],
  ['GET', '/admin/services/:id', 'Get a service', 'Services', 'admin'],
  ['POST', '/admin/services', 'Create a service', 'Services', 'admin'],
  ['PATCH', '/admin/services/reorder', 'Reorder services', 'Services', 'admin'],
  ['PATCH', '/admin/services/:id/status', 'Publish or draft a service', 'Services', 'admin'],
  ['PATCH', '/admin/services/:id/visibility', 'Change service visibility', 'Services', 'admin'],
  ['PATCH', '/admin/services/:id', 'Update a service', 'Services', 'admin'],
  ['DELETE', '/admin/services/:id', 'Delete a service', 'Services', 'admin'],
  ['GET', '/sections', 'List published custom sections', 'Custom sections', 'public'],
  ['GET', '/sections/:key', 'Get a published custom section', 'Custom sections', 'public'],
  ['GET', '/admin/sections', 'List all custom sections', 'Custom sections', 'admin'],
  ['GET', '/admin/sections/:id', 'Get a custom section', 'Custom sections', 'admin'],
  ['POST', '/admin/sections', 'Create a custom section', 'Custom sections', 'admin'],
  ['PATCH', '/admin/sections/reorder', 'Reorder custom sections', 'Custom sections', 'admin'],
  ['PATCH', '/admin/sections/:id/status', 'Publish or draft a custom section', 'Custom sections', 'admin'],
  ['PATCH', '/admin/sections/:id/visibility', 'Change custom section visibility', 'Custom sections', 'admin'],
  ['PATCH', '/admin/sections/:id', 'Update a custom section', 'Custom sections', 'admin'],
  ['DELETE', '/admin/sections/:id', 'Delete a custom section', 'Custom sections', 'admin'],
];

const queryParameters = {
  'GET /projects': ['search', 'category', 'tech', 'featured', 'page', 'limit'],
  'GET /connected-accounts': ['q', 'platform', 'page', 'limit'],
  'GET /admin/connected-accounts': ['q', 'platform', 'visibility'],
  'GET /github/repos': ['includeForks'],
  'GET /github/repos/:owner/:repo/readme-preview': [],
  'GET /education': ['level'],
  'GET /certificates': ['q', 'category'],
  'GET /achievements': ['type'],
  'GET /career': ['type'],
  'GET /resume/generate': ['template'],
  'GET /blogs': ['search', 'category', 'tag'],
  'GET /admin/messages': ['type', 'status', 'search', 'page', 'limit'],
  'GET /admin/notifications': ['isRead', 'page', 'limit'],
  'GET /admin/analytics/summary': ['from', 'to'],
  'GET /admin/analytics/timeseries': ['from', 'to', 'type', 'interval'],
  'GET /admin/content-versions': ['model', 'docId'],
  'GET /admin/content-versions/compare': ['a', 'b'],
  'GET /admin/activity-logs': ['actor', 'action', 'from', 'to', 'page', 'limit'],
  'GET /testimonials': ['page', 'limit'],
  'GET /services': ['page', 'limit'],
  'GET /sections': ['page', 'limit'],
  'GET /workspace/content/projects': [
    'q',
    'category',
    'status',
    'isVisible',
    'isFeatured',
    'publicationStatus',
  ],
  'GET /workspace/content/skills': ['q', 'category', 'status', 'levelLabel', 'isVisible'],
  'GET /workspace/content/education': ['level', 'isVisible'],
  'GET /workspace/content/experience': ['type', 'isVisible'],
  'GET /workspace/content/certificates': ['q', 'category', 'isVisible'],
  'GET /workspace/content/achievements': ['type', 'isVisible'],
  'GET /workspace/content/social-accounts': ['q', 'platform', 'visibility'],
  'GET /workspace/contact-messages': ['page', 'limit', 'status', 'search'],
  'GET /workspace/github/repos': ['includeForks', 'page', 'limit'],
};

const createdResources = new Set([
  'POST /admin/admins',
  'POST /admin/workspaces',
  'POST /admin/uploads',
  'POST /admin/skills',
  'POST /admin/projects',
  'POST /admin/education',
  'POST /admin/certificates',
  'POST /admin/achievements',
  'POST /admin/career',
  'POST /admin/experience',
  'POST /admin/resumes',
  'POST /admin/blogs',
  'POST /contact',
  'POST /admin/ai/knowledge',
  'POST /admin/ai/operation',
  'POST /analytics/track',
  'POST /admin/github/repos/:name/import',
  'POST /admin/connected-accounts',
  'POST /admin/job-applications',
  'POST /admin/linkedin/preview-manual',
  'POST /admin/linkedin/import-manual',
  'POST /admin/testimonials',
  'POST /admin/services',
  'POST /admin/sections',
  'POST /workspace/content/projects',
  'POST /workspace/content/skills',
  'POST /workspace/content/education',
  'POST /workspace/content/experience',
  'POST /workspace/content/certificates',
  'POST /workspace/content/achievements',
  'POST /workspace/content/social-accounts',
  'POST /workspace/resumes',
  'POST /workspace/uploads',
  'POST /workspace/github/repos/:name/import',
  'POST /portfolios/:slug/contact',
]);

const bodylessActions = new Set([
  'PATCH /admin/resumes/:id/activate',
  'PATCH /workspace/resumes/:id/activate',
  'PATCH /admin/notifications/:id/read',
  'PATCH /admin/notifications/read-all',
  'POST /admin/content-versions/:id/restore',
]);

function operationId(method, path) {
  return `${method.toLowerCase()}_${path}`
    .replace(/[{}:]/g, '')
    .split('/')
    .filter(Boolean)
    .join('_')
    .replace(/-/g, '_');
}

function buildOperation([method, path, summary, tag, access, bodyType]) {
  const key = `${method} ${path}`;
  const operation = {
    operationId: operationId(method, path),
    summary,
    description: `Access: ${access}.`,
    tags: [tag],
    responses: {
      200: {
        description: 'Successful response',
        content: { 'application/json': { schema: { $ref: '#/components/schemas/SuccessEnvelope' } } },
      },
      400: {
        description: 'Invalid request',
        content: { 'application/json': { schema: { $ref: '#/components/schemas/ErrorEnvelope' } } },
      },
      401: {
        description: 'Authentication required or invalid',
        content: { 'application/json': { schema: { $ref: '#/components/schemas/ErrorEnvelope' } } },
      },
      404: {
        description: 'Resource not found',
        content: { 'application/json': { schema: { $ref: '#/components/schemas/ErrorEnvelope' } } },
      },
      429: {
        description: 'Rate limit exceeded',
        content: { 'application/json': { schema: { $ref: '#/components/schemas/ErrorEnvelope' } } },
      },
      500: {
        description: 'Unexpected server error',
        content: { 'application/json': { schema: { $ref: '#/components/schemas/ErrorEnvelope' } } },
      },
    },
  };

  if (['admin', 'superadmin', 'bearer', 'workspace-owner'].includes(access)) {
    operation.security = [{ bearerAuth: [] }];
  } else if (access === 'cookie') {
    operation.security = [{ refreshCookie: [] }];
  }

  const pathParameters = [...path.matchAll(/:([A-Za-z0-9_]+)/g)]
    .map(([, name]) => ({
      name,
      in: 'path',
      required: true,
      schema: { type: 'string' },
    }));
  const queries = queryParameters[key] || [];
  operation.parameters = [
    ...pathParameters,
    ...queries.map((name) => ({
      name,
      in: 'query',
      required: ['model', 'docId', 'a', 'b'].includes(name),
      schema: {
        type: ['page', 'limit'].includes(name)
          ? 'integer'
          : ['includeForks', 'isVisible', 'isFeatured'].includes(name)
            ? 'boolean'
            : 'string',
      },
    })),
  ];
  if (operation.parameters.length === 0) delete operation.parameters;

  if (bodyType === 'multipart') {
    const workspaceUpload = key === 'POST /workspace/uploads';
    operation.requestBody = {
      required: true,
      content: {
        'multipart/form-data': {
          schema: {
            type: 'object',
            required: workspaceUpload ? ['file'] : ['file', 'folder'],
            properties: {
              file: { type: 'string', format: 'binary' },
              ...(workspaceUpload ? {} : { folder: { type: 'string' } }),
            },
          },
        },
      },
    };
  } else if (
    ['POST', 'PUT', 'PATCH'].includes(method)
    && !bodylessActions.has(key)
  ) {
    operation.requestBody = {
      required: !['POST /auth/logout', 'POST /auth/refresh'].includes(key),
      description: 'JSON request fields are defined by the endpoint in the API contract.',
      content: {
        'application/json': {
          schema: { type: 'object', additionalProperties: true },
        },
      },
    };
  } else if (key === 'DELETE /admin/uploads') {
    operation.requestBody = {
      required: true,
      description: 'Asset identifiers returned by the upload endpoint.',
      content: {
        'application/json': {
          schema: {
            type: 'object',
            required: ['publicId', 'resourceType'],
            properties: {
              publicId: { type: 'string' },
              resourceType: { type: 'string', enum: ['image', 'raw', 'video'] },
            },
          },
        },
      },
    };
  }
  if (createdResources.has(key)) {
    operation.responses[201] = {
      description: 'Resource created',
      content: { 'application/json': { schema: { $ref: '#/components/schemas/SuccessEnvelope' } } },
    };
  }
  if (key === 'GET /resume/generate') {
    operation.responses[200].content = {
      'application/pdf': { schema: { type: 'string', format: 'binary' } },
    };
  }

  return operation;
}

const paths = {};
for (const endpoint of endpoints) {
  const [method, sourcePath] = endpoint;
  const path = sourcePath.replace(/:([A-Za-z0-9_]+)/g, '{$1}');
  paths[path] = paths[path] || {};
  paths[path][method.toLowerCase()] = buildOperation(endpoint);
}

module.exports = {
  openapi: '3.0.3',
  info: {
    title: 'Portfolio Online API',
    version: '1.0.0',
    description: 'REST API documented by docs/API_CONTRACT.md. Socket.IO admin events use the authenticated access token.',
  },
  servers: [{ url: '/api', description: 'API base path' }],
  tags: [...new Set(endpoints.map((endpoint) => endpoint[3]))]
    .map((name) => ({ name })),
  components: {
    schemas: {
      SuccessEnvelope: {
        type: 'object',
        required: ['success', 'data'],
        properties: {
          success: { type: 'boolean', enum: [true] },
          data: {},
        },
      },
      ErrorEnvelope: {
        type: 'object',
        required: ['success', 'error'],
        properties: {
          success: { type: 'boolean', enum: [false] },
          error: {
            type: 'object',
            required: ['code', 'message'],
            properties: {
              code: { type: 'string' },
              message: { type: 'string' },
              details: { type: 'array', items: { type: 'object' } },
            },
          },
        },
      },
    },
    securitySchemes: {
      bearerAuth: {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT',
      },
      refreshCookie: {
        type: 'apiKey',
        in: 'cookie',
        name: 'refreshToken',
      },
    },
  },
  paths,
};
