const { sendSuccess } = require('../utils/response');
const githubService = require('../services/githubService');

async function getRepositories(req, res) {
  const result = await githubService.getRepositories({
    includeForks: req.query.includeForks,
  });
  return sendSuccess(res, result);
}

async function getProfile(_req, res) {
  return sendSuccess(res, await githubService.getProfile());
}

module.exports = { getProfile, getRepositories };
