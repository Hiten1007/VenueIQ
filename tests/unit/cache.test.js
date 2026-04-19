/**
 * VenueIQ — Cache Utility Unit Tests
 * =====================================
 * Tests for the TTL cache used across services.
 */

import { TTLCache, translationCache, aiResponseCache, venueDataCache } from '../../src/utils/cache.js';

describe('TTL Cache', () => {
  let cache;

  beforeEach(() => {
    cache = new TTLCache(1000, 5); // 1 second TTL, max 5 entries
  });

  describe('set() and get()', () => {
    test('should store and retrieve values', () => {
      cache.set('key1', 'value1');
      expect(cache.get('key1')).toBe('value1');
    });

    test('should return undefined for missing keys', () => {
      expect(cache.get('nonexistent')).toBeUndefined();
    });

    test('should overwrite existing values', () => {
      cache.set('key1', 'old');
      cache.set('key1', 'new');
      expect(cache.get('key1')).toBe('new');
    });

    test('should store objects and arrays', () => {
      const obj = { a: 1, b: [2, 3] };
      cache.set('obj', obj);
      expect(cache.get('obj')).toEqual(obj);
    });

    test('should store null and falsy values', () => {
      cache.set('null', null);
      cache.set('zero', 0);
      cache.set('empty', '');
      cache.set('false', false);
      expect(cache.get('null')).toBeNull();
      expect(cache.get('zero')).toBe(0);
      expect(cache.get('empty')).toBe('');
      expect(cache.get('false')).toBe(false);
    });
  });

  describe('TTL expiration', () => {
    test('should expire entries after TTL', async () => {
      const shortCache = new TTLCache(50); // 50ms TTL
      shortCache.set('temp', 'value');
      expect(shortCache.get('temp')).toBe('value');

      await new Promise((resolve) => setTimeout(resolve, 100));
      expect(shortCache.get('temp')).toBeUndefined();
    });

    test('should support custom TTL per entry', async () => {
      cache.set('long', 'value', 5000); // 5 second custom TTL
      cache.set('short', 'value', 50);  // 50ms custom TTL

      await new Promise((resolve) => setTimeout(resolve, 100));
      expect(cache.get('long')).toBe('value');
      expect(cache.get('short')).toBeUndefined();
    });
  });

  describe('maxSize eviction', () => {
    test('should evict oldest entry when at capacity', () => {
      for (let i = 0; i < 5; i++) {
        cache.set(`key${i}`, `value${i}`);
      }
      expect(cache.size).toBe(5);

      // Adding a 6th item should evict the first
      cache.set('key5', 'value5');
      expect(cache.get('key0')).toBeUndefined();
      expect(cache.get('key5')).toBe('value5');
      expect(cache.size).toBe(5);
    });
  });

  describe('has()', () => {
    test('should return true for existing entries', () => {
      cache.set('exists', 'yes');
      expect(cache.has('exists')).toBe(true);
    });

    test('should return false for missing entries', () => {
      expect(cache.has('nope')).toBe(false);
    });
  });

  describe('delete()', () => {
    test('should remove specific entries', () => {
      cache.set('key1', 'value1');
      cache.delete('key1');
      expect(cache.get('key1')).toBeUndefined();
    });
  });

  describe('clear()', () => {
    test('should remove all entries', () => {
      cache.set('a', 1);
      cache.set('b', 2);
      cache.clear();
      expect(cache.size).toBe(0);
    });
  });

  describe('size', () => {
    test('should return correct count', () => {
      expect(cache.size).toBe(0);
      cache.set('a', 1);
      expect(cache.size).toBe(1);
      cache.set('b', 2);
      expect(cache.size).toBe(2);
    });
  });

  describe('Pre-configured caches', () => {
    test('translationCache should be a TTLCache instance', () => {
      expect(translationCache).toBeInstanceOf(TTLCache);
    });

    test('aiResponseCache should be a TTLCache instance', () => {
      expect(aiResponseCache).toBeInstanceOf(TTLCache);
    });

    test('venueDataCache should be a TTLCache instance', () => {
      expect(venueDataCache).toBeInstanceOf(TTLCache);
    });
  });
});
