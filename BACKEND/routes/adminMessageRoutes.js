const express = require('express');
const asyncHandler = require('../utils/asyncHandler');
const authenticate = require('../middleware/authenticate');
const requirePasswordChange = require('../middleware/requirePasswordChange');
const validate = require('../middleware/validate');
const { schemas } = require('../validators/messageValidators');
const messageController = require('../controllers/contactController');

const router = express.Router();
router.use(authenticate, requirePasswordChange);

router.get('/', validate(schemas.messageList), asyncHandler(messageController.listMessages));
router.post(
  '/:id/reply',
  validate(schemas.messageReply),
  asyncHandler(messageController.replyToMessage),
);
router.patch(
  '/:id/status',
  validate(schemas.messageStatus),
  asyncHandler(messageController.updateMessageStatus),
);
router.get('/:id', validate(schemas.messageId), asyncHandler(messageController.getMessage));

module.exports = router;
