/**
 * VenueIQ — Helpers Unit Tests
 * ===============================
 * Tests for pure utility functions.
 */

import { jest } from '@jest/globals';
import {
  clamp,
  calculateOccupancy,
  classifyRisk,
  formatTime,
  randomInt,
  debounce,
  deepFreeze,
  generateId
} from '../../src/utils/helpers.js';

describe('Helper Utilities', () => {
  describe('clamp()', () => {
    test('should return value when within bounds', () => {
      expect(clamp(5, 0, 10)).toBe(5);
    });

    test('should return min when value is below', () => {
      expect(clamp(-5, 0, 10)).toBe(0);
    });

    test('should return max when value is above', () => {
      expect(clamp(15, 0, 10)).toBe(10);
    });

    test('should handle equal min and max', () => {
      expect(clamp(5, 3, 3)).toBe(3);
    });

    test('should handle boundary values', () => {
      expect(clamp(0, 0, 10)).toBe(0);
      expect(clamp(10, 0, 10)).toBe(10);
    });
  });

  describe('calculateOccupancy()', () => {
    test('should calculate correct ratio', () => {
      expect(calculateOccupancy(250, 500)).toBe(0.5);
    });

    test('should return 0 for zero capacity', () => {
      expect(calculateOccupancy(100, 0)).toBe(0);
    });

    test('should return 0 for negative capacity', () => {
      expect(calculateOccupancy(100, -10)).toBe(0);
    });

    test('should cap at 1 when over capacity', () => {
      expect(calculateOccupancy(600, 500)).toBe(1);
    });

    test('should not return negative values', () => {
      expect(calculateOccupancy(-10, 500)).toBe(0);
    });

    test('should return 0 for empty venue', () => {
      expect(calculateOccupancy(0, 500)).toBe(0);
    });
  });

  describe('classifyRisk()', () => {
    const thresholds = { safe: 0.5, moderate: 0.75, high: 0.9 };

    test('low occupancy should be SAFE', () => {
      expect(classifyRisk(0.3, thresholds)).toBe('SAFE');
    });

    test('medium occupancy should be MODERATE', () => {
      expect(classifyRisk(0.6, thresholds)).toBe('MODERATE');
    });

    test('high occupancy should be HIGH', () => {
      expect(classifyRisk(0.8, thresholds)).toBe('HIGH');
    });

    test('very high occupancy should be CRITICAL', () => {
      expect(classifyRisk(0.95, thresholds)).toBe('CRITICAL');
    });

    test('boundary values should be classified correctly', () => {
      expect(classifyRisk(0.5, thresholds)).toBe('MODERATE');
      expect(classifyRisk(0.75, thresholds)).toBe('HIGH');
      expect(classifyRisk(0.9, thresholds)).toBe('CRITICAL');
    });

    test('zero occupancy should be SAFE', () => {
      expect(classifyRisk(0, thresholds)).toBe('SAFE');
    });
  });

  describe('formatTime()', () => {
    test('should format a Date object', () => {
      const date = new Date('2024-01-15T14:30:45');
      const result = formatTime(date);
      expect(result).toMatch(/14:30:45/);
    });

    test('should format a timestamp number', () => {
      const result = formatTime(Date.now());
      expect(result).toMatch(/\d{2}:\d{2}:\d{2}/);
    });
  });

  describe('randomInt()', () => {
    test('should return value within bounds', () => {
      for (let i = 0; i < 100; i++) {
        const val = randomInt(5, 10);
        expect(val).toBeGreaterThanOrEqual(5);
        expect(val).toBeLessThanOrEqual(10);
      }
    });

    test('should return integer values', () => {
      const val = randomInt(1, 100);
      expect(Number.isInteger(val)).toBe(true);
    });

    test('should handle equal min and max', () => {
      expect(randomInt(7, 7)).toBe(7);
    });
  });

  describe('deepFreeze()', () => {
    test('should prevent modification of properties', () => {
      const obj = deepFreeze({ a: 1, b: { c: 2 } });
      try { obj.a = 999; } catch (_e) { /* strict mode would throw */ }
      try { obj.b.c = 999; } catch (_e) { /* strict mode would throw */ }
      expect(obj.a).toBe(1);
      expect(obj.b.c).toBe(2);
    });
  });

  describe('generateId()', () => {
    test('should generate unique IDs', () => {
      const ids = new Set();
      for (let i = 0; i < 100; i++) {
        ids.add(generateId());
      }
      expect(ids.size).toBe(100);
    });

    test('should use custom prefix', () => {
      const id = generateId('test');
      expect(id.startsWith('test_')).toBe(true);
    });

    test('should use default prefix', () => {
      const id = generateId();
      expect(id.startsWith('evt_')).toBe(true);
    });
  });

  describe('debounce()', () => {
    beforeEach(() => {
      jest.useFakeTimers();
    });

    afterEach(() => {
      jest.useRealTimers();
    });

    test('should delay function execution', () => {
      const fn = jest.fn();
      const debounced = debounce(fn, 200);
      debounced();
      expect(fn).not.toHaveBeenCalled();
      jest.advanceTimersByTime(200);
      expect(fn).toHaveBeenCalledTimes(1);
    });

    test('should reset timer on subsequent calls', () => {
      const fn = jest.fn();
      const debounced = debounce(fn, 200);
      debounced();
      jest.advanceTimersByTime(100);
      debounced(); // Reset timer
      jest.advanceTimersByTime(100);
      expect(fn).not.toHaveBeenCalled();
      jest.advanceTimersByTime(100);
      expect(fn).toHaveBeenCalledTimes(1);
    });

    test('should pass arguments to the debounced function', () => {
      const fn = jest.fn();
      const debounced = debounce(fn, 100);
      debounced('hello', 42);
      jest.advanceTimersByTime(100);
      expect(fn).toHaveBeenCalledWith('hello', 42);
    });
  });
});

