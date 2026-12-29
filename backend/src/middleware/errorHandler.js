const AppError = require('../utils/AppError');
const { sendError } = require('../utils/apiResponse');
const { env } = require('../config/env');

const notFoundHandler = (req, _res, next) => {
  next(new AppError(`Route not found: ${req.method} ${req.originalUrl}`, 404));
};

const errorHandler = (err, _req, res, _next) => {
  let statusCode = err.statusCode || 500;
  let message = err.message || 'Internal server error';
  let errors = err.errors;

  if (err.name === 'CastError') {
    statusCode = 400;
    message = `Invalid ${err.path} format`;
    errors = undefined;
  } else if (err.name === 'ValidationError') {
    statusCode = 400;
    const details = Object.values(err.errors || {}).map((e) => ({
      field: e.path,
      message: e.message,
    }));
    message = details[0]?.message || 'Validation failed';
    errors = details;
  } else if (err.code === 11000) {
    statusCode = 409;
    const keyFields = Object.keys(err.keyPattern || {});
    if (keyFields.includes('email')) {
      message = 'An account with this email already exists';
    } else if (keyFields.includes('user') && keyFields.includes('event')) {
      message = 'You already have an active booking for this event';
    } else {
      message = 'Duplicate resource conflict';
    }
    errors = undefined;
  } else if (
    err.code === 112 ||
    err.codeName === 'WriteConflict' ||
    (typeof err.hasErrorLabel === 'function' && err.hasErrorLabel('TransientTransactionError'))
  ) {
    statusCode = 409;
    message = 'Request conflicted with a concurrent update. Please try again.';
    errors = undefined;
  } else if (
    err.name === 'MongoNetworkError' ||
    err.name === 'MongoServerSelectionError' ||
    err.name === 'MongoTimeoutError'
  ) {
    statusCode = 503;
    message = 'Database service is temporarily unavailable. Please try again.';
    errors = undefined;
  } else if (err.name === 'JsonWebTokenError') {
    statusCode = 401;
    message = 'Invalid authentication token';
    errors = undefined;
  } else if (err.name === 'NotBeforeError') {
    statusCode = 401;
    message = 'Authentication token is not yet active';
    errors = undefined;
  } else if (err.name === 'TokenExpiredError') {
    statusCode = 401;
    message = 'Authentication token has expired';
    errors = undefined;
  } else if (err.type === 'entity.parse.failed') {
    statusCode = 400;
    message = 'Invalid JSON request body';
    errors = undefined;
  } else if (err.type === 'entity.too.large') {
    statusCode = 413;
    message = 'Request body exceeds the maximum allowed size';
    errors = undefined;
  } else if (!err.isOperational) {
    if (env.nodeEnv !== 'test') {
      console.error('[Unhandled Error]', err);
    }
    statusCode = 500;
    message = 'Internal server error';
    errors = undefined;
  }

  return sendError(res, statusCode, message, errors);
};

module.exports = { notFoundHandler, errorHandler };
