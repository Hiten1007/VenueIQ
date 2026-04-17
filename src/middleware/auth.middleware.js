/**
 * VenueIQ — Authentication Middleware
 * =====================================
 * Implements session-based authentication for venue operators.
 * In production, this would integrate with Google OAuth 2.0 / Firebase Auth.
 *
 * @module middleware/auth
 */

import { v4 as uuidv4 } from 'uuid';

/** @type {Map<string, Object>} In-memory session store */
export const sessions = new Map();

/**
 * Generates a new session for a user.
 * @param {Object} user - User details
 * @param {string} user.name - Display name
 * @param {string} user.role - User role ('admin', 'operator', 'viewer')
 * @returns {string} Session token
 */
export function createSession(user) {
  const token = uuidv4();
  sessions.set(token, {
    ...user,
    createdAt: Date.now(),
    expiresAt: Date.now() + 24 * 60 * 60 * 1000 // 24 hours
  });
  return token;
}

/**
 * Validates the session token from the Authorization header.
 * Sets req.user with session data if valid.
 * @param {import('express').Request} req
 * @param {import('express').Response} res
 * @param {Function} next
 */
export function requireAuth(req, res, next) {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({
      error: 'Authentication required',
      message: 'Please provide a valid Bearer token in the Authorization header.'
    });
  }

  const token = authHeader.split(' ')[1];
  const session = sessions.get(token);

  if (!session) {
    return res.status(401).json({
      error: 'Invalid session',
      message: 'Session not found or expired. Please log in again.'
    });
  }

  // Check expiration
  if (Date.now() > session.expiresAt) {
    sessions.delete(token);
    return res.status(401).json({
      error: 'Session expired',
      message: 'Your session has expired. Please log in again.'
    });
  }

  req.user = session;
  next();
}

/**
 * Role-based access control middleware factory.
 * @param {...string} roles - Allowed roles
 * @returns {Function} Express middleware
 */
export function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    if (!roles.includes(req.user.role)) {
      return res.status(403).json({
        error: 'Insufficient permissions',
        message: `This action requires one of the following roles: ${roles.join(', ')}`
      });
    }

    next();
  };
}

/**
 * Optional auth — attaches user if token exists, but doesn't block.
 * @param {import('express').Request} req
 * @param {import('express').Response} res
 * @param {Function} next
 */
export function optionalAuth(req, res, next) {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    const token = authHeader.split(' ')[1];
    const session = sessions.get(token);
    if (session && Date.now() <= session.expiresAt) {
      req.user = session;
    }
  }
  next();
}
