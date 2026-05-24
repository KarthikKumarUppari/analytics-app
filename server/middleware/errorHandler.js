import logger from '../utils/logger.js';

/**
 * Global Error Handler Middleware
 *
 * Catches all errors that bubble up from route handlers and middleware.
 * Logs the full error (including stack) for debugging, but only sends
 * sanitized information to the client.
 *
 * In production:
 *  - No stack traces leaked
 *  - Generic message for unexpected 500s
 *
 * In development:
 *  - Stack trace included in response for faster debugging
 *
 * Must be registered AFTER all routes in server.js (Express identifies
 * error handlers by their 4-parameter signature).
 */
// eslint-disable-next-line no-unused-vars
const errorHandler = (err, req, res, next) => {
  // Default to 500 if no status was set
  const statusCode = err.statusCode || err.status || 500;

  // Log the full error with stack trace for ops/debugging
  logger.error(`${statusCode} - ${err.message}`, {
    url: req.originalUrl,
    method: req.method,
    ip: req.ip,
    ...(statusCode >= 500 && { stack: err.stack }),
  });

  // Build the response
  const response = {
    success: false,
    message: statusCode >= 500 && process.env.NODE_ENV === 'production'
      ? 'Internal server error'
      : err.message || 'Something went wrong',
  };

  // Include stack trace only in development
  if (process.env.NODE_ENV !== 'production') {
    response.stack = err.stack;
  }

  // Mongoose validation errors → 400 with field-level details
  if (err.name === 'ValidationError') {
    response.message = 'Validation failed';
    response.errors = Object.values(err.errors).map((e) => ({
      field: e.path,
      message: e.message,
    }));
    return res.status(400).json(response);
  }

  // Mongoose duplicate key error → 409 Conflict
  if (err.code === 11000) {
    const field = Object.keys(err.keyPattern)[0];
    response.message = `A record with that ${field} already exists`;
    return res.status(409).json(response);
  }

  // Mongoose bad ObjectId → 400
  if (err.name === 'CastError' && err.kind === 'ObjectId') {
    response.message = 'Invalid ID format';
    return res.status(400).json(response);
  }

  res.status(statusCode).json(response);
};

export default errorHandler;
