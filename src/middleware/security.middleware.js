/**
 * VenueIQ — Security Middleware
 * ==============================
 * Implements defense-in-depth security headers and protections.
 * Uses Helmet.js for HTTP security headers (CSP, HSTS, X-Frame-Options, etc.)
 *
 * @module middleware/security
 */

import helmet from 'helmet';
import config from '../config/index.js';

/**
 * Returns an array of security middleware functions.
 * Each middleware addresses a specific attack vector:
 *
 * 1. Helmet — Sets secure HTTP headers (CSP, HSTS, noSniff, etc.)
 * 2. Custom XSS sanitization on request bodies
 * 3. Request size limiting to prevent DoS
 *
 * @returns {Array<Function>} Express middleware functions
 */
export function createSecurityMiddleware() {
  const middlewares = [];

  // 1. Helmet — comprehensive HTTP security headers
  middlewares.push(
    helmet({
      contentSecurityPolicy: {
        directives: {
          defaultSrc: ["'self'"],
          scriptSrc: [
            "'self'",
            "'unsafe-inline'",
            'https://maps.googleapis.com',
            'https://www.gstatic.com',
            'https://www.google.com',
            'https://www.google-analytics.com'
          ],
          styleSrc: ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
          fontSrc: ["'self'", 'https://fonts.gstatic.com'],
          imgSrc: [
            "'self'",
            'data:',
            'https://maps.googleapis.com',
            'https://maps.gstatic.com',
            'https://*.google.com',
            'https://*.googleusercontent.com'
          ],
          connectSrc: [
            "'self'",
            'https://generativelanguage.googleapis.com',
            'https://translation.googleapis.com',
            'https://texttospeech.googleapis.com',
            'wss:',
            'ws:'
          ],
          frameSrc: ["'none'"],
          objectSrc: ["'none'"],
          baseUri: ["'self'"]
        }
      },
      crossOriginEmbedderPolicy: false, // Required for Google Maps
      hsts: {
        maxAge: 31536000,
        includeSubDomains: true,
        preload: true
      }
    })
  );

  // 2. XSS sanitization — strips dangerous characters from request bodies
  middlewares.push(sanitizeInput);

  // 3. Request size limit — prevents memory exhaustion attacks
  middlewares.push(enforceRequestSizeLimit);

  return middlewares;
}

/**
 * Sanitizes user input by escaping HTML-special characters.
 * Prevents reflected and stored XSS attacks.
 * @param {import('express').Request} req
 * @param {import('express').Response} res
 * @param {Function} next
 */
function sanitizeInput(req, res, next) {
  if (req.body && typeof req.body === 'object') {
    req.body = sanitizeObject(req.body);
  }
  next();
}

/**
 * Recursively sanitizes all string values in an object.
 * @param {Object} obj - The object to sanitize
 * @returns {Object} Sanitized object
 */
export function sanitizeObject(obj) {
  const sanitized = {};
  for (const [key, value] of Object.entries(obj)) {
    if (typeof value === 'string') {
      sanitized[key] = escapeHtml(value);
    } else if (typeof value === 'object' && value !== null && !Array.isArray(value)) {
      sanitized[key] = sanitizeObject(value);
    } else if (Array.isArray(value)) {
      sanitized[key] = value.map((item) =>
        typeof item === 'string' ? escapeHtml(item) : item
      );
    } else {
      sanitized[key] = value;
    }
  }
  return sanitized;
}

/**
 * Escapes HTML special characters to prevent XSS.
 * @param {string} str - The string to escape
 * @returns {string} Escaped string
 */
export function escapeHtml(str) {
  const escapeMap = {
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#x27;',
    '/': '&#x2F;'
  };
  return str.replace(/[&<>"'/]/g, (char) => escapeMap[char]);
}

/**
 * Rejects requests with bodies exceeding 10KB.
 * Prevents memory exhaustion and payload-based DoS.
 * @param {import('express').Request} req
 * @param {import('express').Response} res
 * @param {Function} next
 */
function enforceRequestSizeLimit(req, res, next) {
  const MAX_BODY_SIZE = 10 * 1024; // 10KB
  const contentLength = parseInt(req.headers['content-length'], 10);
  if (contentLength > MAX_BODY_SIZE) {
    return res.status(413).json({
      error: 'Payload too large',
      maxSize: '10KB'
    });
  }
  next();
}
