const mongoose = require('mongoose');
const { sendSuccess } = require('../utils/response');

function getHealth(_req, res) {
  const connectionStates = ['disconnected', 'connected', 'connecting', 'disconnecting'];

  return sendSuccess(res, {
    status: 'ok',
    uptime: process.uptime(),
    database: {
      state: connectionStates[mongoose.connection.readyState] || 'unknown',
      connected: mongoose.connection.readyState === 1,
    },
  });
}

module.exports = { getHealth };
