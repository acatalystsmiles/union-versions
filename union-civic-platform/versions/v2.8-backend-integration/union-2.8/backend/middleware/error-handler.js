/**
 * Union v2.8 Backend - Error Handling Middleware
 *
 * Centralized error handling for consistent error responses
 * Maintains Union's user-friendly error messaging philosophy
 */

const config = require('../config/environment');

// Custom error classes
class ValidationError extends Error {
  constructor(message, field = null) {
    super(message);
    this.name = 'ValidationError';
    this.statusCode = 400;
    this.field = field;
  }
}

class NotFoundError extends Error {
  constructor(message = 'Resource not found') {
    super(message);
    this.name = 'NotFoundError';
    this.statusCode = 404;
  }
}

class ExternalAPIError extends Error {
  constructor(message, service = null, statusCode = 502) {
    super(message);
    this.name = 'ExternalAPIError';
    this.service = service;
    this.statusCode = statusCode;
  }
}

class RateLimitError extends Error {
  constructor(message = 'Too many requests') {
    super(message);
    this.name = 'RateLimitError';
    this.statusCode = 429;
  }
}

// User-friendly error messages (maintaining Union's calm aesthetic)
const userFriendlyMessages = {
  ValidationError: 'Please check your input and try again.',
  NotFoundError: 'We couldn\'t find what you\'re looking for.',
  ExternalAPIError: 'We\'re having trouble connecting to our data sources. Please try again in a moment.',
  RateLimitError: 'You\'re making requests too quickly. Please wait a moment and try again.',
  TimeoutError: 'The request is taking longer than expected. Please try again.',
  ConnectionError: 'We\'re experiencing connection issues. Please try again shortly.',
  DatabaseError: 'We\'re having trouble accessing our data. Please try again in a moment.'
};

// Error response formatter
function formatErrorResponse(error, req) {
  const isDevelopment = config.isDevelopment();
  const statusCode = error.statusCode || 500;

  // Base response structure
  const response = {
    error: true,
    message: getUserFriendlyMessage(error),
    timestamp: new Date().toISOString(),
    requestId: req.id || 'unknown'
  };

  // Add development-specific details
  if (isDevelopment) {
    response.details = {
      originalMessage: error.message,
      stack: error.stack,
      name: error.name
    };

    if (error.field) {
      response.details.field = error.field;
    }

    if (error.service) {
      response.details.service = error.service;
    }
  }

  // Add field-specific validation errors
  if (error.name === 'ValidationError' && error.field) {
    response.field = error.field;
  }

  return { statusCode, response };
}

// Get user-friendly error message
function getUserFriendlyMessage(error) {
  // Check if we have a specific user-friendly message
  if (userFriendlyMessages[error.name]) {
    return userFriendlyMessages[error.name];
  }

  // Handle specific error types
  if (error.code === 'ECONNREFUSED') {
    return userFriendlyMessages.ConnectionError;
  }

  if (error.code === 'ETIMEDOUT' || error.name === 'TimeoutError') {
    return userFriendlyMessages.TimeoutError;
  }

  // Default messages based on status code
  switch (error.statusCode) {
    case 400:
      return 'Please check your request and try again.';
    case 401:
      return 'Authentication required.';
    case 403:
      return 'You don\'t have permission to access this resource.';
    case 404:
      return 'We couldn\'t find what you\'re looking for.';
    case 429:
      return 'You\'re making requests too quickly. Please wait a moment and try again.';
    case 500:
      return 'We\'re experiencing technical difficulties. Please try again in a moment.';
    case 502:
    case 503:
    case 504:
      return 'Our service is temporarily unavailable. Please try again shortly.';
    default:
      return 'Something went wrong. Please try again.';
  }
}

// Main error handler middleware
function errorHandler(error, req, res, next) {
  // If response already sent, delegate to default Express error handler
  if (res.headersSent) {
    return next(error);
  }

  // Format error response
  const { statusCode, response } = formatErrorResponse(error, req);

  // Log error (will be handled by logger middleware)
  if (statusCode >= 500) {
    console.error('Server Error:', {
      error: error.message,
      stack: error.stack,
      url: req.originalUrl,
      method: req.method,
      ip: req.ip
    });
  }

  // Send error response
  res.status(statusCode).json(response);
}

// 404 handler for unmatched routes
function notFoundHandler(req, res, next) {
  const error = new NotFoundError(`Route ${req.method} ${req.originalUrl} not found`);
  next(error);
}

// ZIP code validation error handler
function createZipCodeValidationError(zipCode) {
  return new ValidationError(
    `"${zipCode}" is not a valid ZIP code. Please enter a 5-digit ZIP code.`,
    'zipCode'
  );
}

// Congressional API error handler
function createCongressionalAPIError(originalError, operation = 'fetch representatives') {
  let message = `Unable to ${operation} at this time`;

  if (originalError.code === 'ECONNREFUSED') {
    message = 'Congressional data service is temporarily unavailable';
  } else if (originalError.code === 'ETIMEDOUT') {
    message = 'Congressional data request timed out';
  } else if (originalError.response && originalError.response.status === 429) {
    message = 'Congressional data service rate limit reached';
  }

  return new ExternalAPIError(message, 'ProPublica Congress API');
}

// Async error wrapper
function asyncHandler(fn) {
  return function(req, res, next) {
    const fnReturn = fn(req, res, next);
    return Promise.resolve(fnReturn).catch(next);
  };
}

module.exports = {
  // Error classes
  ValidationError,
  NotFoundError,
  ExternalAPIError,
  RateLimitError,

  // Middleware functions
  errorHandler,
  notFoundHandler,

  // Helper functions
  createZipCodeValidationError,
  createCongressionalAPIError,
  asyncHandler,

  // Utility functions
  formatErrorResponse,
  getUserFriendlyMessage
};