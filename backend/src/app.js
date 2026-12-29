const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const { env, validateEnv } = require('./config/env');
const { connectDB } = require('./config/db');
const authRoutes = require('./routes/authRoutes');
const eventRoutes = require('./routes/eventRoutes');
const bookingRoutes = require('./routes/bookingRoutes');
const { notFoundHandler, errorHandler } = require('./middleware/errorHandler');
const { sendSuccess } = require('./utils/apiResponse');

const app = express();

app.use(helmet());

const allowedOrigins = env.corsOrigin
  .split(',')
  .map((origin) => origin.trim().replace(/\/+$/, ''))
  .filter(Boolean);

app.use(
  cors({
    origin: (origin, callback) => {
      const normalizedOrigin = origin ? origin.replace(/\/+$/, '') : origin;
      if (
        !normalizedOrigin ||
        allowedOrigins.includes('*') ||
        allowedOrigins.includes(normalizedOrigin)
      ) {
        return callback(null, true);
      }
      return callback(null, false);
    },
    credentials: true,
  })
);

app.use(express.json({ limit: '100kb' }));

app.get('/api/health', (_req, res) =>
  sendSuccess(res, 200, 'API is running', { status: 'ok' })
);

// Ensure MongoDB is connected on serverless cold starts (e.g. Vercel) before handling API routes.
app.use('/api', async (_req, _res, next) => {
  if (env.nodeEnv === 'test') {
    return next();
  }
  try {
    validateEnv();
    await connectDB(env.mongoUri);
    return next();
  } catch (err) {
    return next(err);
  }
});

app.use('/api/auth', authRoutes);
app.use('/api/events', eventRoutes);
app.use('/api/bookings', bookingRoutes);

app.use(notFoundHandler);
app.use(errorHandler);

module.exports = app;
