const express = require('express');
const asyncHandler = require('../utils/asyncHandler');
const authenticate = require('../middleware/authenticate');
const requirePasswordChange = require('../middleware/requirePasswordChange');
const validate = require('../middleware/validate');
const { schemas } = require('../validators/jobApplicationValidators');
const jobApplications = require('../controllers/jobApplicationController');

const router = express.Router();
router.use(authenticate, requirePasswordChange);
router.get('/', validate(schemas.list), asyncHandler(jobApplications.list));
router.post('/', validate(schemas.create), asyncHandler(jobApplications.create));
router.get('/export.csv', asyncHandler(jobApplications.exportCsv));
router.patch('/:id/status', validate(schemas.transition), asyncHandler(jobApplications.transition));
router.get('/:id', validate(schemas.id), asyncHandler(jobApplications.get));
router.patch('/:id', validate(schemas.update), asyncHandler(jobApplications.update));
router.delete('/:id', validate(schemas.id), asyncHandler(jobApplications.remove));

module.exports = router;
