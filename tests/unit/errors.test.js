/**
 * VenueIQ — Custom Errors Unit Tests
 * =====================================
 * Tests for the structured error hierarchy.
 */

import {
  AppError,
  ValidationError,
  AuthenticationError,
  AuthorizationError,
  NotFoundError,
  RateLimitError,
  ExternalServiceError
} from '../../src/utils/errors.js';

describe('Custom Error Classes', () => {
  describe('AppError (base)', () => {
    test('should set default properties', () => {
      const err = new AppError('Something went wrong');
      expect(err.message).toBe('Something went wrong');
      expect(err.statusCode).toBe(500);
      expect(err.code).toBe('INTERNAL_ERROR');
      expect(err.name).toBe('AppError');
      expect(err.timestamp).toBeDefined();
      expect(err).toBeInstanceOf(Error);
    });

    test('should accept custom status code and error code', () => {
      const err = new AppError('Custom error', 418, 'TEAPOT', { detail: 'test' });
      expect(err.statusCode).toBe(418);
      expect(err.code).toBe('TEAPOT');
      expect(err.context.detail).toBe('test');
    });

    test('toJSON() in dev mode should include context', () => {
      const err = new AppError('msg', 400, 'CODE', { field: 'name' });
      const json = err.toJSON(false);
      expect(json.error).toBe('msg');
      expect(json.code).toBe('CODE');
      expect(json.context.field).toBe('name');
    });

    test('toJSON() in production should hide message and context', () => {
      const err = new AppError('secret info', 500, 'CODE', { sensitive: true });
      const json = err.toJSON(true);
      expect(json.error).toBe('Internal server error');
      expect(json.context).toBeUndefined();
    });

    test('should have a stack trace', () => {
      const err = new AppError('test');
      expect(err.stack).toBeDefined();
      expect(err.stack).toContain('AppError');
    });
  });

  describe('ValidationError', () => {
    test('should be a 400 error', () => {
      const err = new ValidationError('Invalid input');
      expect(err.statusCode).toBe(400);
      expect(err.code).toBe('VALIDATION_ERROR');
      expect(err.name).toBe('ValidationError');
      expect(err).toBeInstanceOf(AppError);
      expect(err).toBeInstanceOf(Error);
    });

    test('should accept context with field details', () => {
      const err = new ValidationError('Bad field', { field: 'email', value: 'not-an-email' });
      expect(err.context.field).toBe('email');
    });
  });

  describe('AuthenticationError', () => {
    test('should be a 401 error with default message', () => {
      const err = new AuthenticationError();
      expect(err.statusCode).toBe(401);
      expect(err.code).toBe('AUTH_ERROR');
      expect(err.message).toBe('Authentication required');
    });

    test('should accept custom message', () => {
      const err = new AuthenticationError('Token expired');
      expect(err.message).toBe('Token expired');
    });
  });

  describe('AuthorizationError', () => {
    test('should be a 403 error', () => {
      const err = new AuthorizationError();
      expect(err.statusCode).toBe(403);
      expect(err.code).toBe('FORBIDDEN');
    });

    test('should accept context with required roles', () => {
      const err = new AuthorizationError('Need admin', { requiredRoles: ['admin'] });
      expect(err.context.requiredRoles).toContain('admin');
    });
  });

  describe('NotFoundError', () => {
    test('should be a 404 error', () => {
      const err = new NotFoundError('Zone', 42);
      expect(err.statusCode).toBe(404);
      expect(err.code).toBe('NOT_FOUND');
      expect(err.message).toContain('Zone not found: 42');
      expect(err.context.resource).toBe('Zone');
      expect(err.context.identifier).toBe(42);
    });

    test('should work without identifier', () => {
      const err = new NotFoundError('Resource');
      expect(err.message).toBe('Resource not found');
    });
  });

  describe('RateLimitError', () => {
    test('should be a 429 error', () => {
      const err = new RateLimitError();
      expect(err.statusCode).toBe(429);
      expect(err.code).toBe('RATE_LIMIT');
    });
  });

  describe('ExternalServiceError', () => {
    test('should be a 502 error', () => {
      const err = new ExternalServiceError('Gemini AI', 'API key invalid');
      expect(err.statusCode).toBe(502);
      expect(err.code).toBe('EXTERNAL_SERVICE_ERROR');
      expect(err.message).toContain('Gemini AI');
      expect(err.context.service).toBe('Gemini AI');
      expect(err.context.detail).toBe('API key invalid');
    });
  });

  describe('Error hierarchy', () => {
    test('all errors should extend AppError and Error', () => {
      const errors = [
        new ValidationError('test'),
        new AuthenticationError(),
        new AuthorizationError(),
        new NotFoundError('test'),
        new RateLimitError(),
        new ExternalServiceError('test')
      ];

      errors.forEach((err) => {
        expect(err).toBeInstanceOf(AppError);
        expect(err).toBeInstanceOf(Error);
      });
    });

    test('each error should have a unique name matching its class', () => {
      const errors = [
        new ValidationError('test'),
        new AuthenticationError(),
        new AuthorizationError(),
        new NotFoundError('test'),
        new RateLimitError(),
        new ExternalServiceError('test')
      ];

      errors.forEach((err) => {
        expect(err.name).toBe(err.constructor.name);
      });
    });
  });
});
