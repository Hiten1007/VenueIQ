/**
 * VenueIQ — Rate Limiter Middleware
 * ===================================
 * Tiered rate limiting using express-rate-limit.
 * Different limits for standard, AI, and translation endpoints.
 *
 * @module middleware/rate-limiter
 */

import rateLimit from 'express-rate-limit';
import config from '../config/index.js';

/**
 * Standard rate limiter for general API endpoints.
 * Default: 100 requests per 15-minute window.
 */
export const standardLimiter = rateLimit({
  windowMs: config.rateLimit.windowMs,
  max: config.rateLimit.maxRequests,
  message: {
    error: 'Too many requests',
    message: 'Rate limit exceeded. Please try again later.',
    retryAfter: Math.ceil(config.rateLimit.windowMs / 1000)
  },
  standardHeaders: true,
  legacyHeaders: false
});

/**
 * Stricter rate limiter for AI/Gemini endpoints.
 * AI calls are expensive — limit to 20 per 15 minutes.
 */
export const aiLimiter = rateLimit({
  windowMs: config.rateLimit.windowMs,
  max: 20,
  message: {
    error: 'AI rate limit exceeded',
    message: 'Too many AI requests. Please wait before sending more.',
    retryAfter: Math.ceil(config.rateLimit.windowMs / 1000)
  },
  standardHeaders: true,
  legacyHeaders: false
});

/**
 * Rate limiter for translation endpoints.
 * Moderate limit: 50 per 15 minutes.
 */
export const translationLimiter = rateLimit({
  windowMs: config.rateLimit.windowMs,
  max: 50,
  message: {
    error: 'Translation rate limit exceeded',
    message: 'Too many translation requests. Please wait.',
    retryAfter: Math.ceil(config.rateLimit.windowMs / 1000)
  },
  standardHeaders: true,
  legacyHeaders: false
});
