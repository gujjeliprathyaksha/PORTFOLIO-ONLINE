const jwt = require('jsonwebtoken');
const { Server } = require('socket.io');
const Admin = require('../models/Admin');
const env = require('../config/env');

const ADMIN_ROOM = 'admins';
let io = null;

function initSocket(server) {
  io = new Server(server, {
    cors: {
      origin: env.corsOrigins,
      credentials: true,
    },
  });

  io.use((socket, next) => {
    const token = socket.handshake.auth && socket.handshake.auth.token;
    if (typeof token !== 'string' || !token) {
      return next(new Error('UNAUTHENTICATED'));
    }

    let payload;
    try {
      payload = jwt.verify(token, env.jwtAccessSecret);
    } catch (error) {
      const code = error.name === 'TokenExpiredError' ? 'TOKEN_EXPIRED' : 'UNAUTHENTICATED';
      return next(new Error(code));
    }

    Admin.findById(payload.sub)
      .select('_id isActive')
      .then((admin) => {
        if (!admin || !admin.isActive) {
          return next(new Error('UNAUTHENTICATED'));
        }
        socket.data.adminId = admin.id;
        return next();
      })
      .catch(() => next(new Error('UNAUTHENTICATED')));
  });

  io.on('connection', (socket) => {
    socket.join(ADMIN_ROOM);
  });

  return io;
}

function getIO() {
  return io;
}

module.exports = { ADMIN_ROOM, getIO, initSocket };
