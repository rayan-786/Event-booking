const app = require('./app');
const { env, validateEnv } = require('./config/env');
const { connectDB, disconnectDB } = require('./config/db');
const User = require('./models/User');
const Event = require('./models/Event');
const Booking = require('./models/Booking');

const startServer = async () => {
  try {
    validateEnv();
    await connectDB(env.mongoUri);
    // Ensure critical indexes (including the unique partial booking index) exist before traffic.
    await Promise.all([User.init(), Event.init(), Booking.init()]);
    console.log('MongoDB connected and indexes initialized');

    const server = app.listen(env.port, () => {
      console.log(`Server running in ${env.nodeEnv} mode on port ${env.port}`);
    });

    const shutdown = async (signal) => {
      console.log(`${signal} received. Shutting down gracefully...`);
      server.close(async () => {
        await disconnectDB();
        process.exit(0);
      });
    };

    process.on('SIGTERM', () => shutdown('SIGTERM'));
    process.on('SIGINT', () => shutdown('SIGINT'));
  } catch (err) {
    console.error('Failed to start server:', err.message);
    await disconnectDB();
    process.exit(1);
  }
};

// Export Express app for serverless platforms (e.g. Vercel); only listen when run directly.
if (require.main === module) {
  startServer();
}

module.exports = app;
