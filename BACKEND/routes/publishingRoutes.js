const express = require('express');
const asyncHandler = require('../utils/asyncHandler');
const { robots, sitemap } = require('../controllers/publishingController');

const router = express.Router();
router.get('/robots.txt', asyncHandler(robots));
router.get('/sitemap.xml', asyncHandler(sitemap));

module.exports = router;
