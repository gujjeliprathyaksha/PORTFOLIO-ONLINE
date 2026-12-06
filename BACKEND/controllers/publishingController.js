const Settings = require('../models/Settings');
const Project = require('../models/Project');
const Blog = require('../models/Blog');
const Service = require('../models/Service');
const env = require('../config/env');

function escapeXml(value) {
  return String(value || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function baseUrl() {
  return (env.clientUrl || '').replace(/\/$/, '');
}

async function robots(_req, res) {
  const settings = await Settings.findOne({ singletonKey: 'site' });
  const indexAllowed = settings?.publishing?.robotsIndex !== false;
  res.type('text/plain');
  return res.send([
    'User-agent: *',
    indexAllowed ? 'Allow: /' : 'Disallow: /',
    'Disallow: /admin',
  ].join('\n'));
}

async function sitemap(_req, res) {
  const settings = await Settings.findOne({ singletonKey: 'site' });
  if (settings?.publishing?.sitemapEnabled === false) {
    return res.status(404).send('Sitemap is disabled');
  }

  const now = new Date();
  const [projects, blogs, services] = await Promise.all([
    Project.find({
      isVisible: true,
      $or: [
        { publicationStatus: 'published' },
        { publicationStatus: { $exists: false } },
      ],
    }).select('slug updatedAt'),
    Blog.find({
      status: 'published',
      publishedAt: { $lte: now },
    }).select('slug updatedAt'),
    Service.find({
      status: 'published',
      publishedAt: { $lte: now },
      isVisible: true,
    }).select('slug updatedAt'),
  ]);

  const origin = baseUrl();
  const urls = [
    ['', 'daily'],
    ['portfolio', 'weekly'],
    ['projects', 'weekly'],
    ['blog', 'weekly'],
    ['resume', 'monthly'],
    ['career-guidance', 'monthly'],
  ].map(([path, changefreq]) => ({
    loc: `${origin}/${path}`.replace(/\/$/, '') || origin,
    changefreq,
  }));

  for (const project of projects) {
    urls.push({
      loc: `${origin}/projects/${project.slug}`,
      lastmod: project.updatedAt,
      changefreq: 'monthly',
    });
  }
  for (const blog of blogs) {
    urls.push({
      loc: `${origin}/blog/${blog.slug}`,
      lastmod: blog.updatedAt,
      changefreq: 'weekly',
    });
  }
  for (const service of services) {
    urls.push({
      loc: `${origin}/services/${service.slug}`,
      lastmod: service.updatedAt,
      changefreq: 'monthly',
    });
  }

  const body = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...urls.map((url) => [
      '  <url>',
      `    <loc>${escapeXml(url.loc)}</loc>`,
      url.lastmod ? `    <lastmod>${url.lastmod.toISOString()}</lastmod>` : '',
      `    <changefreq>${url.changefreq}</changefreq>`,
      '  </url>',
    ].filter(Boolean).join('\n')),
    '</urlset>',
  ].join('\n');

  res.type('application/xml');
  return res.send(body);
}

module.exports = { robots, sitemap };
