const express = require('express');
const asyncHandler = require('../utils/asyncHandler');
const authenticate = require('../middleware/authenticate');
const authorize = require('../middleware/authorize');
const requirePasswordChange = require('../middleware/requirePasswordChange');
const workspaceDashboardController = require('../controllers/workspaceDashboardController');

const router = express.Router();
router.use(authenticate, requirePasswordChange, authorize('workspace-owner'));
router.get('/', asyncHandler(workspaceDashboardController.getSummary));

module.exports = router;
