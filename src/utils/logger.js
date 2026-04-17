/**
 * VenueIQ — Logger Utility
 * ==========================
 * Structured logging with severity levels and timestamps.
 * Outputs JSON in production for log aggregation tools.
 *
 * @module utils/logger
 */

import config from '../config/index.js';

/** Log severity levels */
const LEVELS = { DEBUG: 0, INFO: 1, WARN: 2, ERROR: 3 };
const CURRENT_LEVEL = config.isProduction ? LEVELS.INFO : LEVELS.DEBUG;

/**
 * Creates a structured log entry.
 * @param {string} level - Log level name
 * @param {string} message - Log message
 * @param {Object} [meta={}] - Additional metadata
 */
function log(level, message, meta = {}) {
  if (LEVELS[level] < CURRENT_LEVEL) return;

  const entry = {
    timestamp: new Date().toISOString(),
    level,
    message,
    ...meta
  };

  if (config.isProduction) {
    console.log(JSON.stringify(entry));
  } else {
    const icon = { DEBUG: '🔍', INFO: 'ℹ️', WARN: '⚠️', ERROR: '❌' }[level];
    console.log(`${icon} [${entry.timestamp}] ${level}: ${message}`, Object.keys(meta).length ? meta : '');
  }
}

const logger = {
  debug: (msg, meta) => log('DEBUG', msg, meta),
  info: (msg, meta) => log('INFO', msg, meta),
  warn: (msg, meta) => log('WARN', msg, meta),
  error: (msg, meta) => log('ERROR', msg, meta)
};

export default logger;
