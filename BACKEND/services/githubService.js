const ApiError = require('../utils/ApiError');
const Settings = require('../models/Settings');
const GithubConnection = require('../models/GithubConnection');
const env = require('../config/env');
const cacheService = require('./cacheService');

const CACHE_TTL_MS = 10 * 60 * 1000;
const CACHE_TTL_SECONDS = CACHE_TTL_MS / 1000;
const STALE_TTL_SECONDS = 30 * 24 * 60 * 60;
const REQUEST_TIMEOUT_MS = 8000;
const README_PREVIEW_LIMIT = 2000;

function requestHeaders() {
  const headers = {
    Accept: 'application/vnd.github+json',
    'User-Agent': 'portfolio-online-backend',
  };
  if (env.githubToken) {
    headers.Authorization = `Bearer ${env.githubToken}`;
  }
  return headers;
}

async function getGithubUsername() {
  const settings = await Settings.findOne().select('githubUsername');
  if (!settings || !settings.githubUsername) {
    throw new ApiError(503, 'GITHUB_UNAVAILABLE', 'GitHub is not configured');
  }
  return settings.githubUsername;
}

function rateLimitState(response) {
  const remaining = Number.parseInt(response.headers?.get?.('x-ratelimit-remaining') || '', 10);
  const reset = Number.parseInt(response.headers?.get?.('x-ratelimit-reset') || '', 10);
  return {
    remaining: Number.isFinite(remaining) ? remaining : null,
    resetAt: Number.isFinite(reset) ? new Date(reset * 1000) : null,
  };
}

async function recordFailure(username, error, status = 'failed') {
  await GithubConnection.findOneAndUpdate(
    { singletonKey: 'github' },
    {
      $set: {
        username,
        status,
        lastError: error.message || 'GitHub request failed',
      },
    },
    { upsert: true, new: true },
  );
}

async function fetchGithub(path) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  let response;
  try {
    response = await fetch(`https://api.github.com${path}`, {
      headers: requestHeaders(),
      signal: controller.signal,
    });
  } catch (error) {
    if (error.name === 'AbortError') {
      throw new ApiError(504, 'GITHUB_TIMEOUT', 'GitHub did not respond in time');
    }
    throw error;
  } finally {
    clearTimeout(timer);
  }

  const rateLimit = rateLimitState(response);
  if (response.status === 403 && rateLimit.remaining === 0) {
    const resetSeconds = rateLimit.resetAt
      ? Math.max(0, Math.ceil((rateLimit.resetAt.getTime() - Date.now()) / 1000))
      : null;
    throw new ApiError(
      429,
      'GITHUB_RATE_LIMITED',
      'GitHub API rate limit reached',
      resetSeconds !== null ? [{ resetAfterSeconds: resetSeconds }] : undefined,
    );
  }
  if (response.status === 404) {
    throw new ApiError(404, 'GITHUB_RESOURCE_NOT_FOUND', 'GitHub resource was not found');
  }
  if (!response.ok) {
    throw new ApiError(
      502,
      'GITHUB_UNAVAILABLE',
      `GitHub returned ${response.status}`,
    );
  }
  return { data: await response.json(), rateLimit };
}

async function getPublicRepositoriesForUsername(username) {
  try {
    const result = await fetchGithub(
      `/users/${encodeURIComponent(username)}/repos?per_page=100&sort=updated`,
    );
    return result.data.map((repo) => ({
      name: repo.name,
      description: repo.description,
      language: repo.language,
      stars: repo.stargazers_count,
      forks: repo.forks_count,
      url: repo.html_url,
      updatedAt: repo.updated_at,
      topics: Array.isArray(repo.topics) ? repo.topics : [],
      isFork: repo.fork,
      defaultBranch: repo.default_branch || null,
    }));
  } catch (error) {
    if (error instanceof ApiError) throw error;
    throw new ApiError(503, 'GITHUB_UNAVAILABLE', 'GitHub is temporarily unavailable');
  }
}

async function getPublicProfileForUsername(username) {
  try {
    const result = await fetchGithub(`/users/${encodeURIComponent(username)}`);
    return {
      username: result.data.login,
      avatarUrl: result.data.avatar_url,
      publicRepos: result.data.public_repos,
      followers: result.data.followers,
      profileUrl: result.data.html_url,
    };
  } catch (error) {
    if (error instanceof ApiError) throw error;
    throw new ApiError(503, 'GITHUB_UNAVAILABLE', 'GitHub is temporarily unavailable');
  }
}

async function getRepositories({ includeForks = false, page = 1, limit = 100, forceRefresh = false, adminView = false } = {}) {
  const username = await getGithubUsername();
  const cacheKey = `github:repos:${username}`;
  const staleKey = `github:stale:repos:${username}`;
  let repositories = forceRefresh ? null : await cacheService.get(cacheKey);

  if (!repositories) {
    await GithubConnection.findOneAndUpdate(
      { singletonKey: 'github' },
      { $set: { username, status: 'syncing', lastError: '' } },
      { upsert: true, new: true },
    );
    try {
      const result = await fetchGithub(
        `/users/${encodeURIComponent(username)}/repos?per_page=100&sort=updated`,
      );
      repositories = result.data.map((repo) => ({
        name: repo.name,
        description: repo.description,
        language: repo.language,
        stars: repo.stargazers_count,
        forks: repo.forks_count,
        url: repo.html_url,
        updatedAt: repo.updated_at,
        topics: Array.isArray(repo.topics) ? repo.topics : [],
        isFork: repo.fork,
        defaultBranch: repo.default_branch || null,
      }));
      await Promise.all([
        cacheService.set(cacheKey, repositories, CACHE_TTL_SECONDS),
        cacheService.set(staleKey, repositories, STALE_TTL_SECONDS),
      ]);
      await GithubConnection.findOneAndUpdate(
        { singletonKey: 'github' },
        {
          $set: {
            username,
            status: 'connected',
            lastSyncAt: new Date(),
            lastError: '',
            rateLimitRemaining: result.rateLimit.remaining,
            rateLimitResetAt: result.rateLimit.resetAt,
          },
        },
        { upsert: true },
      );
    } catch (error) {
      repositories = await cacheService.get(staleKey);
      if (!repositories) {
        if (error instanceof ApiError) {
          await recordFailure(username, error, error.code === 'GITHUB_RATE_LIMITED' ? 'rate_limited' : 'failed');
          throw error;
        }
        await recordFailure(username, error);
        throw new ApiError(503, 'GITHUB_UNAVAILABLE', 'GitHub is temporarily unavailable');
      }
    }
  }

  const settings = await Settings.findOne().select('githubSelectedRepos');
  const selected = new Set(settings?.githubSelectedRepos || []);
  const filtered = repositories
    .filter((repo) => includeForks || !repo.isFork)
    .map((repo) => ({
      name: repo.name,
      description: repo.description,
      language: repo.language,
      stars: repo.stars,
      forks: repo.forks,
      url: repo.url,
      updatedAt: repo.updatedAt,
      topics: repo.topics,
      ...(adminView ? { isSelected: selected.has(repo.name) } : {}),
    }));

  const start = (page - 1) * limit;
  const items = filtered.slice(start, start + limit);
  return {
    items,
    pagination: {
      page,
      limit,
      total: filtered.length,
      pages: Math.ceil(filtered.length / limit),
    },
  };
}

async function getProfile() {
  const username = await getGithubUsername();
  const cacheKey = `github:profile:${username}`;
  const staleKey = `github:stale:profile:${username}`;
  const cached = await cacheService.get(cacheKey);
  if (cached) return cached;

  try {
    const result = await fetchGithub(`/users/${encodeURIComponent(username)}`);
    const response = result.data;
    const value = {
      username: response.login,
      avatarUrl: response.avatar_url,
      publicRepos: response.public_repos,
      followers: response.followers,
      profileUrl: response.html_url,
    };
    await Promise.all([
      cacheService.set(cacheKey, value, CACHE_TTL_SECONDS),
      cacheService.set(staleKey, value, STALE_TTL_SECONDS),
    ]);
    return value;
  } catch (error) {
    const stale = await cacheService.get(staleKey);
    if (!stale) {
      if (error instanceof ApiError) throw error;
      throw new ApiError(503, 'GITHUB_UNAVAILABLE', 'GitHub is temporarily unavailable');
    }
    return stale;
  }
}

async function getReadmePreview(repoName) {
  const username = await getGithubUsername();
  const cacheKey = `github:readme:${username}:${repoName}`;
  const cached = await cacheService.get(cacheKey);
  if (cached) return cached;

  const result = await fetchGithub(
    `/repos/${encodeURIComponent(username)}/${encodeURIComponent(repoName)}/readme`,
  );
  let preview = '';
  if (typeof result.data.content === 'string') {
    preview = Buffer.from(result.data.content, 'base64')
      .toString('utf8')
      .slice(0, README_PREVIEW_LIMIT);
  }
  const value = {
    name: result.data.name,
    preview,
    truncated: preview.length === README_PREVIEW_LIMIT,
  };
  await cacheService.set(cacheKey, value, CACHE_TTL_SECONDS);
  return value;
}

async function getConnectionStatus() {
  const settings = await Settings.findOne().select('githubUsername githubSelectedRepos');
  const connection = await GithubConnection.findOne({ singletonKey: 'github' });
  return {
    provider: 'github',
    configured: Boolean(settings && settings.githubUsername),
    username: settings?.githubUsername || '',
    status: connection?.status || (settings?.githubUsername ? 'connected' : 'not_configured'),
    lastSyncAt: connection?.lastSyncAt || null,
    lastError: connection?.status === 'failed' || connection?.status === 'rate_limited'
      ? connection.lastError
      : '',
    rateLimitRemaining: connection?.rateLimitRemaining ?? null,
    rateLimitResetAt: connection?.rateLimitResetAt || null,
    selectedRepositories: settings?.githubSelectedRepos || [],
  };
}

async function configureConnection(username) {
  let settings = await Settings.findOne({ singletonKey: 'site' });
  if (!settings) settings = await Settings.create({ singletonKey: 'site' });
  settings.githubUsername = username;
  await settings.save();
  await clearCache();
  await GithubConnection.findOneAndUpdate(
    { singletonKey: 'github' },
    { $set: { username, status: 'connected', lastError: '' } },
    { upsert: true, new: true },
  );
  return getConnectionStatus();
}

async function setSelectedRepositories(names) {
  let settings = await Settings.findOne({ singletonKey: 'site' });
  if (!settings) settings = await Settings.create({ singletonKey: 'site' });
  settings.githubSelectedRepos = [...new Set(names)];
  await settings.save();
  await clearCache();
  return getConnectionStatus();
}

function clearCache() {
  return cacheService.del('github:');
}

module.exports = {
  clearCache,
  configureConnection,
  getConnectionStatus,
  getProfile,
  getPublicProfileForUsername,
  getPublicRepositoriesForUsername,
  getReadmePreview,
  getRepositories,
  setSelectedRepositories,
};
