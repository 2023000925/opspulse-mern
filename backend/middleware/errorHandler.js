const config = require('../config/env');
const AppError = require('../utils/AppError');

/**
 * Centralized Express error handler. Normalizes Mongoose, JWT, and operational errors.
 */
function errorHandler(err, _req, res, _next) {
  let error = err;

  if (err.name === 'CastError') {
    error = new AppError(`Invalid ${err.path}: ${err.value}`, 400);
  } else if (err.code === 11000) {
    const field = Object.keys(err.keyValue || {})[0] || 'field';
    error = new AppError(`Duplicate value for ${field}. Please use another value.`, 409);
  } else if (err.name === 'ValidationError') {
    const messages = Object.values(err.errors).map((val) => val.message);
    error = new AppError(messages.join('. '), 400, messages);
  } else if (err.type === 'entity.too.large') {
    error = new AppError('Request payload exceeds maximum allowed size.', 413);
  }

  const statusCode = error.statusCode || 500;
  const response = {
    success: false,
    message: error.isOperational ? error.message : 'An unexpected server error occurred.'
  };

  if (error.details) {
    response.details = error.details;
  }

  if (config.nodeEnv === 'development' && !error.isOperational) {
    response.stack = err.stack;
  }

  res.status(statusCode).json(response);
}

function notFoundHandler(req, _res, next) {
  next(new AppError(`Route not found: ${req.method} ${req.originalUrl}`, 404));
}

module.exports = { errorHandler, notFoundHandler };
