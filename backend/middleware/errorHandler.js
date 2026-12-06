const db = require('../config/db');

/**
 * Handles requests to undefined API routes.
 */
function notFoundHandler(req, res) {
  res.status(404).json({
    success: false,
    message: `Route not found: ${req.method} ${req.originalUrl}`,
  });
}

/**
 * Verifies MongoDB connection is active before processing database routes.
 */
function requireDatabaseConnection(req, res, next) {
  if (!db.isDatabaseConnected()) {
    return res.status(503).json({
      success: false,
      message: 'Database connection is currently unavailable. Please try again later.',
    });
  }
  return next();
}

/**
 * Centralized Express error handler.
 * Maps validation, cast, and JSON syntax errors to 400 responses and hides internals in production.
 */
function errorHandler(err, req, res, _next) {
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({
      success: false,
      message: 'Malformed JSON request body',
    });
  }

  if (err.name === 'ValidationError') {
    const errors = {};
    for (const [field, detail] of Object.entries(err.errors || {})) {
      errors[field] = detail.message;
    }
    return res.status(400).json({
      success: false,
      message: 'Validation failed',
      errors,
    });
  }

  if (err.name === 'CastError') {
    return res.status(400).json({
      success: false,
      message: 'Invalid identifier provided',
    });
  }

  const statusCode = err.statusCode || 500;
  const isProduction = process.env.NODE_ENV === 'production';

  const response = {
    success: false,
    message:
      statusCode >= 500 && isProduction
        ? 'An unexpected internal server error occurred'
        : err.message || 'An unexpected error occurred',
  };

  if (err.errors) {
    response.errors = err.errors;
  }

  if (statusCode >= 500 && !isProduction) {
    console.error('[Server Error]', err);
  }

  return res.status(statusCode).json(response);
}

module.exports = {
  notFoundHandler,
  requireDatabaseConnection,
  errorHandler,
};
