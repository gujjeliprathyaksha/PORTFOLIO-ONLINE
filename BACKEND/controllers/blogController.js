const Blog = require('../models/Blog');
const ApiError = require('../utils/ApiError');
const { escapeRegex } = require('../utils/regex');
const { sendSuccess } = require('../utils/response');
const cacheService = require('../services/cacheService');
const { publicListKey } = require('../utils/cacheKeys');

function publicBlogFilter(now = new Date()) {
  return {
    status: 'published',
    publishedAt: { $lte: now },
  };
}

async function listPublicBlogs(req, res) {
  const cacheKey = publicListKey('Blog', req.query);
  const cached = await cacheService.get(cacheKey);
  if (cached) return sendSuccess(res, cached);

  const filter = publicBlogFilter();
  const { search, category, tag } = req.query;

  if (category) filter.category = category;
  if (tag) filter.tags = tag;
  if (search) {
    const matcher = new RegExp(escapeRegex(search), 'i');
    filter.$or = [
      { 'title.en': matcher },
      { 'title.te': matcher },
      { 'title.hi': matcher },
      { tags: matcher },
      { category: matcher },
    ];
  }

  const items = await Blog.find(filter)
    .select('title slug excerpt coverImage category tags publishedAt readingTime createdAt')
    .sort({ publishedAt: -1, _id: -1 });
  const payload = { items };
  await cacheService.set(cacheKey, payload, 60);
  return sendSuccess(res, payload);
}

async function getPublicBlog(req, res) {
  const filter = publicBlogFilter();
  filter.slug = req.params.slug;
  const post = await Blog.findOne(filter);
  if (!post) {
    throw new ApiError(404, 'NOT_FOUND', 'Blog post not found');
  }

  const relatedCriteria = [];
  if (post.category) relatedCriteria.push({ category: post.category });
  if (post.tags.length > 0) relatedCriteria.push({ tags: { $in: post.tags } });

  const related = relatedCriteria.length > 0
    ? await Blog.find({
      ...publicBlogFilter(),
      _id: { $ne: post._id },
      $or: relatedCriteria,
    })
      .select('title slug excerpt coverImage category tags publishedAt readingTime')
      .sort({ publishedAt: -1, _id: -1 })
      .limit(3)
    : [];

  return sendSuccess(res, { post, related });
}

module.exports = { getPublicBlog, listPublicBlogs };
