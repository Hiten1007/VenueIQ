/**
 * VenueIQ — Custom Error Classes
 * =================================
 * Structured error hierarchy for type-safe error handling.
 * Each error carries an HTTP status code, an error code,
 * and optional context for structured logging.
 *
 * @module utils/errors
 */

/**
 * Base application error with HTTP status and error code.
 * All custom errors extend this class.
 */
export class AppError extends Error {
  /**
   * @param {string} message - Human-readable error message
   * @param {number} [statusCode=500] - HTTP status code
   * @param {string} [code='INTERNAL_ERROR'] - Machine-readable error code
   * @param {Object} [context={}] - Additional context for logging
   */
  constructor(message, statusCode = 500, code = 'INTERNAL_ERROR', context = {}) {
    super(message);
    this.name = this.constructor.name;
    this.statusCode = statusCode;
    this.code = code;
    this.context = context;
    this.timestamp = Date.now();

    // Capture stack trace (V8 engines only)
    if (Error.captureStackTrace) {
      Error.captureStackTrace(this, this.constructor);
    }
  }

  /** Serializes the error for API responses (hides internals in production). */
  toJSON(isProduction = false) {
    return {
      error: isProduction ? 'Internal server error' : this.message,
      code: this.code,
      ...(isProduction ? {} : { context: this.context })
    };
  }
}

/**
 * 400 — Validation or bad request error.
 */
export class ValidationError extends AppError {
  /**
   * @param {string} message - Validation failure description
   * @param {Object} [context={}] - Field-level error details
   */
  constructor(message, context = {}) {
    super(message, 400, 'VALIDATION_ERROR', context);
  }
}

/**
 * 401 — Authentication required or session expired.
 */
export class AuthenticationError extends AppError {
  /**
   * @param {string} [message='Authentication required']
   */
  constructor(message = 'Authentication required') {
    super(message, 401, 'AUTH_ERROR');
  }
}

/**
 * 403 — Authorization failure (insufficient permissions).
 */
export class AuthorizationError extends AppError {
  /**
   * @param {string} [message='Insufficient permissions']
   * @param {Object} [context={}] - Required roles, etc.
   */
  constructor(message = 'Insufficient permissions', context = {}) {
    super(message, 403, 'FORBIDDEN', context);
  }
}

/**
 * 404 — Requested resource not found.
 */
export class NotFoundError extends AppError {
  /**
   * @param {string} resource - The resource type that was not found
   * @param {string|number} [identifier] - The identifier that was looked up
   */
  constructor(resource, identifier) {
    const msg = identifier
      ? `${resource} not found: ${identifier}`
      : `${resource} not found`;
    super(msg, 404, 'NOT_FOUND', { resource, identifier });
  }
}

/**
 * 429 — Rate limit exceeded.
 */
export class RateLimitError extends AppError {
  /**
   * @param {string} [message='Rate limit exceeded. Please try again later.']
   */
  constructor(message = 'Rate limit exceeded. Please try again later.') {
    super(message, 429, 'RATE_LIMIT');
  }
}

/**
 * 502/503 — External service (Google API) failure.
 */
export class ExternalServiceError extends AppError {
  /**
   * @param {string} serviceName - Name of the failing service
   * @param {string} [detail] - Upstream error detail
   */
  constructor(serviceName, detail) {
    super(
      `${serviceName} is temporarily unavailable`,
      502,
      'EXTERNAL_SERVICE_ERROR',
      { service: serviceName, detail }
    );
  }
}
