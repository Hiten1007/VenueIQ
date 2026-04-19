/**
 * VenueIQ — Helper Utilities
 * ============================
 * Pure utility functions used across the application.
 * All functions are side-effect free and easily testable.
 *
 * @module utils/helpers
 */

import { RiskLevel } from './constants.js';

/**
 * Clamps a value between a minimum and maximum.
 * @param {number} value - The value to clamp
 * @param {number} min - Minimum bound
 * @param {number} max - Maximum bound
 * @returns {number} Clamped value
 */
export function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

/**
 * Calculates the occupancy percentage for a zone.
 * @param {number} currentCount - Current number of people
 * @param {number} maxCapacity - Maximum zone capacity
 * @returns {number} Occupancy ratio between 0 and 1
 */
export function calculateOccupancy(currentCount, maxCapacity) {
  if (maxCapacity <= 0) return 0;
  return clamp(currentCount / maxCapacity, 0, 1);
}

/**
 * Determines the risk level based on occupancy.
 * @param {number} occupancy - Occupancy ratio (0–1)
 * @param {Object} thresholds - Risk thresholds
 * @param {number} thresholds.safe - Below this is SAFE
 * @param {number} thresholds.moderate - Below this is MODERATE
 * @param {number} thresholds.high - Below this is HIGH, above is CRITICAL
 * @returns {'SAFE'|'MODERATE'|'HIGH'|'CRITICAL'} Risk classification
 */
export function classifyRisk(occupancy, thresholds) {
  if (occupancy < thresholds.safe) return RiskLevel.SAFE;
  if (occupancy < thresholds.moderate) return RiskLevel.MODERATE;
  if (occupancy < thresholds.high) return RiskLevel.HIGH;
  return RiskLevel.CRITICAL;
}

/**
 * Formats a timestamp to a human-readable string.
 * @param {number|Date} timestamp - Unix timestamp or Date object
 * @returns {string} Formatted time string (HH:MM:SS)
 */
export function formatTime(timestamp) {
  const date = timestamp instanceof Date ? timestamp : new Date(timestamp);
  return date.toLocaleTimeString('en-US', {
    hour12: false,
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit'
  });
}

/**
 * Generates a random integer between min and max (inclusive).
 * @param {number} min - Minimum value
 * @param {number} max - Maximum value
 * @returns {number} Random integer
 */
export function randomInt(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

/**
 * Creates a debounced version of a function.
 * Prevents excessive calls (e.g., to Google APIs).
 * @param {Function} fn - Function to debounce
 * @param {number} delay - Delay in ms
 * @returns {Function} Debounced function
 */
export function debounce(fn, delay) {
  let timer = null;
  return function (...args) {
    clearTimeout(timer);
    timer = setTimeout(() => fn.apply(this, args), delay);
  };
}

/**
 * Deep-freezes an object to prevent mutation.
 * @param {Object} obj - Object to freeze
 * @returns {Object} Frozen object
 */
export function deepFreeze(obj) {
  Object.freeze(obj);
  Object.getOwnPropertyNames(obj).forEach((prop) => {
    const value = obj[prop];
    if (value && typeof value === 'object' && !Object.isFrozen(value)) {
      deepFreeze(value);
    }
  });
  return obj;
}

/**
 * Generates a unique ID for alerts and events.
 * @param {string} [prefix='evt'] - ID prefix
 * @returns {string} Unique identifier
 */
export function generateId(prefix = 'evt') {
  const timestamp = Date.now().toString(36);
  const random = Math.random().toString(36).substring(2, 8);
  return `${prefix}_${timestamp}_${random}`;
}
