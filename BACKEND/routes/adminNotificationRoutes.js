const express = require('express');
const asyncHandler = require('../utils/asyncHandler');
const authenticate = require('../middleware/authenticate');
const requirePasswordChange = require('../middleware/requirePasswordChange');
const validate = require('../middleware/validate');
const { schemas } = require('../validators/messageValidators');
const notificationController = require('../controllers/notificationController');

const router = express.Router();
router.use(authenticate, requirePasswordChange);

router.get(
  '/unread-count',
  asyncHandler(notificationController.unreadCount),
);
router.patch(
  '/read-all',
  asyncHandler(notificationController.markAllNotificationsRead),
);
router.get(
  '/',
  validate(schemas.notificationList),
  asyncHandler(notificationController.listNotifications),
);
router.patch(
  '/:id/read',
  validate(schemas.notificationId),
  asyncHandler(notificationController.markNotificationRead),
);

module.exports = router;
