/**
 * VenueIQ — Security Middleware Unit Tests
 * ===========================================
 * Tests for XSS sanitization, HTML escaping, and request size limits.
 */

import { sanitizeObject, escapeHtml } from '../../src/middleware/security.middleware.js';

describe('Security Middleware', () => {
  describe('escapeHtml()', () => {
    test('should escape HTML special characters', () => {
      expect(escapeHtml('<script>alert("xss")</script>')).not.toContain('<script>');
      expect(escapeHtml('<script>')).toBe('&lt;script&gt;');
    });

    test('should escape ampersands', () => {
      expect(escapeHtml('foo & bar')).toBe('foo &amp; bar');
    });

    test('should escape quotes', () => {
      expect(escapeHtml('"double"')).toContain('&quot;');
      expect(escapeHtml("'single'")).toContain('&#x27;');
    });

    test('should escape forward slashes', () => {
      expect(escapeHtml('a/b')).toContain('&#x2F;');
    });

    test('should return empty string unchanged', () => {
      expect(escapeHtml('')).toBe('');
    });

    test('should not modify strings without special characters', () => {
      expect(escapeHtml('Hello World')).toBe('Hello World');
    });

    test('should handle multiple special characters', () => {
      const input = '<img src="x" onerror="alert(1)">';
      const result = escapeHtml(input);
      expect(result).not.toContain('<');
      expect(result).not.toContain('>');
      expect(result).not.toContain('"');
    });
  });

  describe('sanitizeObject()', () => {
    test('should sanitize string values in objects', () => {
      const result = sanitizeObject({ name: '<script>alert(1)</script>' });
      expect(result.name).not.toContain('<script>');
    });

    test('should preserve non-string values', () => {
      const result = sanitizeObject({ count: 42, active: true, nothing: null });
      expect(result.count).toBe(42);
      expect(result.active).toBe(true);
      expect(result.nothing).toBeNull();
    });

    test('should recursively sanitize nested objects', () => {
      const result = sanitizeObject({
        outer: 'safe',
        nested: { inner: '<b>bold</b>' }
      });
      expect(result.nested.inner).not.toContain('<b>');
    });

    test('should sanitize string items in arrays', () => {
      const result = sanitizeObject({
        items: ['<em>italic</em>', 42, 'safe']
      });
      expect(result.items[0]).not.toContain('<em>');
      expect(result.items[1]).toBe(42);
      expect(result.items[2]).toBe('safe');
    });

    test('should handle empty objects', () => {
      expect(sanitizeObject({})).toEqual({});
    });

    test('should handle deeply nested structures', () => {
      const result = sanitizeObject({
        a: { b: { c: { d: '<script>' } } }
      });
      expect(result.a.b.c.d).toBe('&lt;script&gt;');
    });
  });
});
