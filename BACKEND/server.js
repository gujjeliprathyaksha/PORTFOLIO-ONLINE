const http = require('http');
const mongoose = require('mongoose');
const app = require('./app');
const env = require('./config/env');
const cacheService = require('./services/cacheService');
const { initSocket } = require('./sockets');

if (env.nodeEnv !== 'test') {
  const server = http.createServer(app);
  const io = initSocket(server);

  const shutdown = async (signal) => {
    console.info(`${signal} received; shutting down gracefully`);
    io.close(async () => {
      try {
        await cacheService.close();
      } catch (cacheError) {
        console.error('Cache shutdown failed:', cacheError.name);
        process.exitCode = 1;
      }
      try {
        await mongoose.disconnect();
      } catch (disconnectError) {
        console.error('MongoDB shutdown failed:', disconnectError.name);
        process.exitCode = 1;
      }

      process.exit();
    });
  };

  const start = async () => {
    try {
      await mongoose.connect(env.mongoUri);
      server.listen(env.port, () => {
        console.info(`API server listening on port ${env.port}`);
      });
    } catch (error) {
      console.error('Unable to connect to MongoDB:', error.name);
      process.exitCode = 1;
      try {
        await cacheService.close();
      } catch (cacheError) {
        console.error('Cache shutdown failed:', cacheError.name);
      }
    }
  };

  process.once('SIGTERM', () => shutdown('SIGTERM'));
  process.once('SIGINT', () => shutdown('SIGINT'));
  start();
}
