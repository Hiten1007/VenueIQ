/**
 * VenueIQ — Centralized Configuration
 * =====================================
 * All environment variables are validated and exported from here.
 * No other file should read process.env directly.
 *
 * Security: Each Google service gets a dedicated API key
 * following the principle of least privilege.
 *
 * @module config
 */

import 'dotenv/config';

/**
 * Validates that all required environment variables are present.
 * Logs warnings for missing optional variables in development.
 * @throws {Error} If critical variables are missing in production
 */
function validateEnv() {
  const required = ['GEMINI_API_KEY'];
  const optional = [
    'GOOGLE_MAPS_API_KEY',
    'GOOGLE_TRANSLATE_API_KEY',
    'GOOGLE_TTS_API_KEY'
  ];

  const missing = required.filter((key) => !process.env[key]);

  if (missing.length > 0 && process.env.NODE_ENV === 'production') {
    throw new Error(
      `Missing required environment variables: ${missing.join(', ')}`
    );
  }

  if (missing.length > 0) {
    console.warn(
      `⚠️  Missing environment variables (non-critical in dev): ${missing.join(', ')}`
    );
  }

  const missingOptional = optional.filter((key) => !process.env[key]);
  if (missingOptional.length > 0) {
    console.warn(
      `ℹ️  Optional variables not set: ${missingOptional.join(', ')}`
    );
  }
}

validateEnv();

/**
 * @typedef {Object} GoogleConfig
 * @property {string} geminiApiKey - Google AI Studio key for Gemini
 * @property {string} mapsApiKey - Google Cloud key for Maps JavaScript API
 * @property {string} translateApiKey - Google Cloud key for Translation API
 * @property {string} ttsApiKey - Google Cloud key for Text-to-Speech API
 */

/**
 * @typedef {Object} AppConfig
 * @property {number} port - Server port
 * @property {string} nodeEnv - Node environment
 * @property {boolean} isProduction - Whether running in production
 * @property {GoogleConfig} google - Google API credentials
 * @property {Object} rateLimit - Rate limiting configuration
 * @property {Object} ws - WebSocket configuration
 * @property {Object} venue - Venue simulation defaults
 */

/** @type {AppConfig} Application configuration */
const config = {
  /** Server settings */
  port: parseInt(process.env.PORT, 10) || 3000,
  nodeEnv: process.env.NODE_ENV || 'development',
  isProduction: process.env.NODE_ENV === 'production',

  /**
   * Google Service API keys — each service gets a dedicated key
   * for credential isolation and least-privilege security.
   */
  google: {
    /** Gemini AI (Google AI Studio) — crowd management assistant */
    geminiApiKey: process.env.GEMINI_API_KEY || '',
    /** Google Maps JavaScript API — venue mapping and heatmaps */
    mapsApiKey: process.env.GOOGLE_MAPS_API_KEY || '',
    /** Google Cloud Translation API — multi-language support */
    translateApiKey: process.env.GOOGLE_TRANSLATE_API_KEY || '',
    /** Google Cloud Text-to-Speech API — audio announcements */
    ttsApiKey: process.env.GOOGLE_TTS_API_KEY || ''
  },

  /** Rate limiting configuration */
  rateLimit: {
    windowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS, 10) || 15 * 60 * 1000,
    maxRequests: parseInt(process.env.RATE_LIMIT_MAX_REQUESTS, 10) || 100
  },

  /** WebSocket configuration */
  ws: {
    heartbeatInterval:
      parseInt(process.env.WS_HEARTBEAT_INTERVAL, 10) || 30000
  },

  /** Venue simulation defaults */
  venue: {
    totalZones: 8,
    maxCapacityPerZone: 500,
    updateIntervalMs: 3000,
    alertThresholds: {
      safe: 0.5,
      moderate: 0.75,
      high: 0.9
    }
  }
};

export default config;
