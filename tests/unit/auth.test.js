/**
 * VenueIQ — Auth Middleware Unit Tests
 * =======================================
 * Tests for session management, token validation,
 * and role-based access control.
 */

import { jest } from '@jest/globals';
import {
  createSession,
  requireAuth,
  requireRole,
  optionalAuth,
  sessions
} from '../../src/middleware/auth.middleware.js';

describe('Auth Middleware', () => {
  beforeEach(() => {
    sessions.clear();
  });

  describe('createSession()', () => {
    test('should return a token string', () => {
      const token = createSession({ name: 'Operator1', role: 'admin' });
      expect(typeof token).toBe('string');
      expect(token.length).toBeGreaterThan(10);
    });

    test('should store session in sessions map', () => {
      const token = createSession({ name: 'Test', role: 'viewer' });
      expect(sessions.has(token)).toBe(true);
    });

    test('session should include user data and timestamps', () => {
      const token = createSession({ name: 'Admin', role: 'admin' });
      const session = sessions.get(token);
      expect(session.name).toBe('Admin');
      expect(session.role).toBe('admin');
      expect(session.createdAt).toBeDefined();
      expect(session.expiresAt).toBeGreaterThan(session.createdAt);
    });

    test('session should expire in 24 hours', () => {
      const token = createSession({ name: 'Test', role: 'operator' });
      const session = sessions.get(token);
      const twentyFourHours = 24 * 60 * 60 * 1000;
      const diff = session.expiresAt - session.createdAt;
      expect(diff).toBe(twentyFourHours);
    });

    test('each call should generate a unique token', () => {
      const t1 = createSession({ name: 'A', role: 'admin' });
      const t2 = createSession({ name: 'B', role: 'admin' });
      expect(t1).not.toBe(t2);
    });
  });

  describe('requireAuth()', () => {
    /** Creates a mock Express req/res/next tuple. */
    function mockReqRes(headers = {}) {
      const req = { headers };
      const res = {
        status: jest.fn().mockReturnThis(),
        json: jest.fn().mockReturnThis()
      };
      const next = jest.fn();
      return { req, res, next };
    }

    test('should reject requests without Authorization header', () => {
      const { req, res, next } = mockReqRes();
      requireAuth(req, res, next);
      expect(res.status).toHaveBeenCalledWith(401);
      expect(next).not.toHaveBeenCalled();
    });

    test('should reject non-Bearer tokens', () => {
      const { req, res, next } = mockReqRes({ authorization: 'Basic abc' });
      requireAuth(req, res, next);
      expect(res.status).toHaveBeenCalledWith(401);
    });

    test('should reject invalid tokens', () => {
      const { req, res, next } = mockReqRes({ authorization: 'Bearer invalidtoken' });
      requireAuth(req, res, next);
      expect(res.status).toHaveBeenCalledWith(401);
    });

    test('should accept valid tokens and set req.user', () => {
      const token = createSession({ name: 'Admin', role: 'admin' });
      const { req, res, next } = mockReqRes({ authorization: `Bearer ${token}` });
      requireAuth(req, res, next);
      expect(next).toHaveBeenCalled();
      expect(req.user.name).toBe('Admin');
    });

    test('should reject expired sessions', () => {
      const token = createSession({ name: 'Expired', role: 'viewer' });
      // Manually expire the session
      const session = sessions.get(token);
      session.expiresAt = Date.now() - 1000;
      const { req, res, next } = mockReqRes({ authorization: `Bearer ${token}` });
      requireAuth(req, res, next);
      expect(res.status).toHaveBeenCalledWith(401);
      expect(sessions.has(token)).toBe(false);
    });
  });

  describe('requireRole()', () => {
    function mockReqRes(user) {
      const req = { user };
      const res = {
        status: jest.fn().mockReturnThis(),
        json: jest.fn().mockReturnThis()
      };
      const next = jest.fn();
      return { req, res, next };
    }

    test('should pass if user has the required role', () => {
      const middleware = requireRole('admin', 'operator');
      const { req, res, next } = mockReqRes({ name: 'A', role: 'admin' });
      middleware(req, res, next);
      expect(next).toHaveBeenCalled();
    });

    test('should reject if user lacks the required role', () => {
      const middleware = requireRole('admin');
      const { req, res, next } = mockReqRes({ name: 'V', role: 'viewer' });
      middleware(req, res, next);
      expect(res.status).toHaveBeenCalledWith(403);
    });

    test('should reject if no user is present', () => {
      const middleware = requireRole('admin');
      const { req, res, next } = mockReqRes(undefined);
      middleware(req, res, next);
      expect(res.status).toHaveBeenCalledWith(401);
    });
  });

  describe('optionalAuth()', () => {
    test('should set req.user if valid token is present', () => {
      const token = createSession({ name: 'Opt', role: 'viewer' });
      const req = { headers: { authorization: `Bearer ${token}` } };
      const res = {};
      const next = jest.fn();
      optionalAuth(req, res, next);
      expect(req.user).toBeDefined();
      expect(req.user.name).toBe('Opt');
      expect(next).toHaveBeenCalled();
    });

    test('should proceed without user if no token', () => {
      const req = { headers: {} };
      const res = {};
      const next = jest.fn();
      optionalAuth(req, res, next);
      expect(req.user).toBeUndefined();
      expect(next).toHaveBeenCalled();
    });

    test('should proceed without user if token is invalid', () => {
      const req = { headers: { authorization: 'Bearer bad-token' } };
      const res = {};
      const next = jest.fn();
      optionalAuth(req, res, next);
      expect(req.user).toBeUndefined();
      expect(next).toHaveBeenCalled();
    });
  });
});
