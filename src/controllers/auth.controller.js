/**
 * VenueIQ — Authentication Controller
 * ======================================
 * REST API endpoints for user authentication and session management.
 * In production, integrates with Google OAuth 2.0.
 *
 * Endpoints:
 * - POST /api/auth/login  — Create a session
 * - GET  /api/auth/me     — Get current user profile
 * - POST /api/auth/logout — Invalidate session
 *
 * Google Service: Google OAuth 2.0
 *
 * @module controllers/auth
 */

import { Router } from 'express';
import { createSession, requireAuth, sessions } from '../middleware/auth.middleware.js';
import { VALID_ROLES } from '../utils/constants.js';
import logger from '../utils/logger.js';

const router = Router();

/**
 * POST /api/auth/login
 * Creates a session for a venue operator.
 * In production, this would validate a Google OAuth token.
 *
 * @example
 * // Request:
 * POST /api/auth/login
 * { "name": "Operator1", "role": "admin" }
 *
 * // Response:
 * { "message": "Login successful", "token": "uuid", "user": { ... } }
 */
router.post('/login', (req, res) => {
  const { name, role = 'viewer' } = req.body;

  if (!name || typeof name !== 'string' || name.length < 2) {
    return res.status(400).json({ error: 'Name is required (min 2 characters)' });
  }

  if (!VALID_ROLES.includes(role)) {
    return res.status(400).json({ error: 'Invalid role', validRoles: VALID_ROLES });
  }

  const token = createSession({ name, role });
  logger.info('User session created', { name, role });

  res.json({
    message: 'Login successful',
    token,
    user: { name, role },
    expiresIn: '24h'
  });
});

/**
 * GET /api/auth/me
 * Returns the authenticated user's profile.
 * Requires a valid Bearer token.
 */
router.get('/me', requireAuth, (req, res) => {
  res.json({
    user: {
      name: req.user.name,
      role: req.user.role,
      sessionCreated: new Date(req.user.createdAt).toISOString()
    }
  });
});

/**
 * POST /api/auth/logout
 * Invalidates the current session.
 * Requires a valid Bearer token.
 */
router.post('/logout', requireAuth, (req, res) => {
  const token = req.headers.authorization.split(' ')[1];
  sessions.delete(token);
  logger.info('User session invalidated', { name: req.user.name });

  res.json({ message: 'Logged out successfully' });
});

export default router;
