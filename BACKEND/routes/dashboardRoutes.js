const express = require('express');
const asyncHandler = require('../utils/asyncHandler');
const authenticate = require('../middleware/authenticate');
const requirePasswordChange = require('../middleware/requirePasswordChange');
const dashboardController = require('../controllers/dashboardController');

const router = express.Router();
router.use(authenticate, requirePasswordChange);
router.get('/summary', asyncHandler(dashboardController.getSummary));

module.exports = router;
