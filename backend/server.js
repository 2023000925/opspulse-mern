const app = require('./app');
const config = require('./config/env');
const { connectDB, disconnectDB } = require('./config/db');
const { startScheduler, stopScheduler } = require('./jobs/monitorScheduler');

async function startServer() {
  if (!config.jwtSecret) {
    console.error('[OpsPulse] Fatal: JWT_SECRET is not set in environment variables.');
    process.exit(1);
  }

  try {
    await connectDB(config.mongodbUri);
    console.log('[OpsPulse] Connected to MongoDB.');

    const server = app.listen(config.port, () => {
      console.log(`[OpsPulse] API server running on http://localhost:${config.port}`);
    });

    if (config.enableMonitoringScheduler) {
      startScheduler();
      console.log('[OpsPulse] Automated HTTP monitoring scheduler started.');
    }

    const shutdown = async (signal) => {
      console.log(`[OpsPulse] Received ${signal}. Shutting down gracefully...`);
      stopScheduler();
      server.close(async () => {
        await disconnectDB();
        process.exit(0);
      });
    };

    process.on('SIGINT', () => shutdown('SIGINT'));
    process.on('SIGTERM', () => shutdown('SIGTERM'));
  } catch (err) {
    console.error('[OpsPulse] Failed to start server:', err.message);
    process.exit(1);
  }
}

startServer();
