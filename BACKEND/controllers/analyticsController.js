const AnalyticsEvent = require('../models/AnalyticsEvent');
const Blog = require('../models/Blog');
const Project = require('../models/Project');
const ApiError = require('../utils/ApiError');
const { sendSuccess } = require('../utils/response');
const analyticsService = require('../services/analyticsService');

const DAY_MS = 24 * 60 * 60 * 1000;

function isValidDay(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

function shiftDay(day, offset) {
  const date = new Date(`${day}T00:00:00.000Z`);
  date.setUTCDate(date.getUTCDate() + offset);
  return date.toISOString().slice(0, 10);
}

function getDateRange(query) {
  const to = query.to || new Date().toISOString().slice(0, 10);
  const from = query.from || shiftDay(to, -29);
  if (!isValidDay(from) || !isValidDay(to) || from > to) {
    throw new ApiError(400, 'VALIDATION_ERROR', 'A valid from/to date range is required');
  }

  const numberOfDays = (Date.parse(`${to}T00:00:00.000Z`)
    - Date.parse(`${from}T00:00:00.000Z`)) / DAY_MS + 1;
  if (numberOfDays > 366) {
    throw new ApiError(400, 'VALIDATION_ERROR', 'Analytics date range cannot exceed 366 days');
  }

  return { from, to };
}

async function track(req, res) {
  if (['contact_submit', 'ai_chat'].includes(req.body.type)) {
    throw new ApiError(
      400,
      'INVALID_ANALYTICS_TYPE',
      'This analytics event type is recorded by the server',
    );
  }

  await analyticsService.trackEvent({
    type: req.body.type,
    target: req.body.target || '',
    section: req.body.section || '',
    req,
  });
  return sendSuccess(res, { tracked: true }, 201);
}

function topItemsPipeline(type, match, collectionName, titlePath, countName) {
  return [
    { $match: { ...match, type, target: { $nin: ['', null] } } },
    { $group: { _id: '$target', [countName]: { $sum: 1 } } },
    { $sort: { [countName]: -1, _id: 1 } },
    { $limit: 10 },
    {
      $lookup: {
        from: collectionName,
        localField: '_id',
        foreignField: 'slug',
        as: 'content',
      },
    },
    { $unwind: { path: '$content', preserveNullAndEmptyArrays: true } },
    {
      $project: {
        _id: 0,
        slug: '$_id',
        title: { $ifNull: [`$content.${titlePath}`, ''] },
        [countName]: 1,
      },
    },
  ];
}

async function summary(req, res) {
  const { from, to } = getDateRange(req.query);
  const match = { workspaceId: 'single-owner', day: { $gte: from, $lte: to } };
  const [typeCounts, topProjects, topBlogs] = await Promise.all([
    AnalyticsEvent.aggregate([
      { $match: match },
      { $group: { _id: '$type', count: { $sum: 1 } } },
    ]),
    AnalyticsEvent.aggregate(topItemsPipeline(
      'project_view',
      match,
      Project.collection.name,
      'title.en',
      'views',
    )),
    AnalyticsEvent.aggregate(topItemsPipeline(
      'blog_view',
      match,
      Blog.collection.name,
      'title.en',
      'views',
    )),
  ]);

  const totals = Object.fromEntries(AnalyticsEvent.eventTypes.map((type) => [type, 0]));
  typeCounts.forEach(({ _id, count }) => {
    totals[_id] = count;
  });

  return sendSuccess(res, { totals, topProjects, topBlogs });
}

function dateKeys(from, to, interval) {
  const cursor = new Date(`${from}T00:00:00.000Z`);
  const end = new Date(`${to}T00:00:00.000Z`);
  if (interval === 'month') {
    cursor.setUTCDate(1);
    end.setUTCDate(1);
  }

  const keys = [];
  while (cursor <= end) {
    keys.push(interval === 'month'
      ? cursor.toISOString().slice(0, 7)
      : cursor.toISOString().slice(0, 10));
    if (interval === 'month') {
      cursor.setUTCMonth(cursor.getUTCMonth() + 1);
    } else {
      cursor.setUTCDate(cursor.getUTCDate() + 1);
    }
  }
  return keys;
}

async function timeseries(req, res) {
  const { from, to } = getDateRange(req.query);
  const match = { workspaceId: 'single-owner', day: { $gte: from, $lte: to } };
  if (req.query.type) match.type = req.query.type;
  const interval = req.query.interval || 'day';
  const groupDate = interval === 'month'
    ? { $substrBytes: ['$day', 0, 7] }
    : '$day';
  const counts = await AnalyticsEvent.aggregate([
    { $match: match },
    { $group: { _id: groupDate, count: { $sum: 1 } } },
    { $sort: { _id: 1 } },
  ]);
  const countByDate = new Map(counts.map(({ _id, count }) => [_id, count]));
  const series = dateKeys(from, to, interval)
    .map((date) => ({ date, count: countByDate.get(date) || 0 }));
  return sendSuccess(res, series);
}

module.exports = { summary, timeseries, track };
