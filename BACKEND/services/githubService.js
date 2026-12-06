const ApiError = require('../utils/ApiError');
const Settings = require('../models/Settings');
const env = require('../config/env');
const cacheService = require('./cacheService');

const CACHE_TTL_MS = 10 * 60 * 1000;
const CACHE_TTL_SECONDS = CACHE_TTL_MS / 1000;
const STALE_TTL_SECONDS = 30 * 24 * 60 * 60;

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

async function fetchGithub(path) {
  const response = await fetch(`https://api.github.com${path}`, {
    headers: requestHeaders(),
  });
  if (!response.ok) {
    throw new Error(`GitHub returned ${response.status}`);
  }
  return response.json();
}

async function getRepositories({ includeForks = false } = {}) {
  const username = await getGithubUsername();
  const cacheKey = `github:repos:${username}`;
  const staleKey = `github:stale:repos:${username}`;
  const cached = await cacheService.get(cacheKey);
  let repositories;

  if (cached) {
    repositories = cached;
  } else {
    try {
      const response = await fetchGithub(
        `/users/${encodeURIComponent(username)}/repos?per_page=100&sort=updated`,
      );
      repositories = response.map((repo) => ({
        name: repo.name,
        description: repo.description,
        language: repo.language,
        stars: repo.stargazers_count,
        forks: repo.forks_count,
        url: repo.html_url,
        updatedAt: repo.updated_at,
        topics: Array.isArray(repo.topics) ? repo.topics : [],
        isFork: repo.fork,
      }));
      await Promise.all([
        cacheService.set(cacheKey, repositories, CACHE_TTL_SECONDS),
        cacheService.set(staleKey, repositories, STALE_TTL_SECONDS),
      ]);
    } catch (_error) {
      repositories = await cacheService.get(staleKey);
      if (!repositories) {
        throw new ApiError(503, 'GITHUB_UNAVAILABLE', 'GitHub is temporarily unavailable');
      }
    }
  }

  return {
    items: repositories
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
      })),
  };
}

async function getProfile() {
  const username = await getGithubUsername();
  const cacheKey = `github:profile:${username}`;
  const staleKey = `github:stale:profile:${username}`;
  const cached = await cacheService.get(cacheKey);
  if (cached) return cached;

  try {
    const response = await fetchGithub(`/users/${encodeURIComponent(username)}`);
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
  } catch (_error) {
    const stale = await cacheService.get(staleKey);
    if (!stale) {
      throw new ApiError(503, 'GITHUB_UNAVAILABLE', 'GitHub is temporarily unavailable');
    }
    return stale;
  }
}

function clearCache() {
  return cacheService.del('github:');
}

module.exports = { clearCache, getProfile, getRepositories };
