/**
 * VenueIQ — Authentication Controller
 * ======================================
 * REST API endpoints for user authentication and session management.
 * In production, integrates with Google OAuth 2.0.
 *
 * Google Service: Google OAuth 2.0
 *
 * @module controllers/auth
 */

import { Router } from 'express';
import { createSession, requireAuth, sessions } from '../middleware/auth.middleware.js';

const router = Router();

/**
 * POST /api/auth/login
 * Creates a session for a venue operator.
 * In production, this would validate a Google OAuth token.
 */
router.post('/login', (req, res) => {
  const { name, role = 'viewer' } = req.body;

  if (!name || typeof name !== 'string' || name.length < 2) {
    return res.status(400).json({ error: 'Name is required (min 2 characters)' });
  }

  const validRoles = ['admin', 'operator', 'viewer'];
  if (!validRoles.includes(role)) {
    return res.status(400).json({ error: 'Invalid role', validRoles });
  }

  const token = createSession({ name, role });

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
 */
router.post('/logout', requireAuth, (req, res) => {
  const token = req.headers.authorization.split(' ')[1];
  sessions.delete(token);

  res.json({ message: 'Logged out successfully' });
});

export default router;
