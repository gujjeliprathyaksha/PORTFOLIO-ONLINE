const jwt = require('jsonwebtoken');
const { Server } = require('socket.io');
const Admin = require('../models/Admin');
const env = require('../config/env');
const { setAuthenticatedWorkspaceContext } = require('../middleware/workspaceContext');

const ADMIN_ROOM = 'workspace:single-owner:admins';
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
    const handshakeKeys = Object.keys(socket.handshake.auth || {}).map((key) => (
      key.toLowerCase().replace(/-/g, '_')
    ));
    const workspaceKeys = new Set([
      'tenant',
      'tenantid',
      'tenant_id',
      'workspace',
      'workspaceid',
      'workspace_id',
      'owner',
      'ownerid',
      'owner_id',
    ]);
    if (handshakeKeys.some((key) => workspaceKeys.has(key))) {
      return next(new Error('WORKSPACE_SELECTOR_NOT_ALLOWED'));
    }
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
      .select('_id isActive role')
      .then((admin) => {
        if (!admin || !admin.isActive || !['admin', 'superadmin'].includes(admin.role)) {
          return next(new Error('UNAUTHENTICATED'));
        }
        socket.data.adminId = admin.id;
        setAuthenticatedWorkspaceContext(socket.data, admin);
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
