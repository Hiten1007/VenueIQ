/**
 * VenueIQ — Centralized Configuration
 * =====================================
 * All environment variables are validated and exported from here.
 * No other file should read process.env directly.
 *
 * @module config
 */

import 'dotenv/config';

/**
 * Validates that all required environment variables are present.
 * Logs warnings for missing optional variables.
 * @throws {Error} If critical variables are missing in production
 */
function validateEnv() {
  const required = ['GEMINI_API_KEY'];
  const optional = ['GOOGLE_API_KEY'];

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

/** @type {Object} Application configuration */
const config = {
  /** Server settings */
  port: parseInt(process.env.PORT, 10) || 3000,
  nodeEnv: process.env.NODE_ENV || 'development',
  isProduction: process.env.NODE_ENV === 'production',

  /** Google Service API keys */
  google: {
    /** Separate key for Gemini (AI Studio) */
    geminiApiKey: process.env.GEMINI_API_KEY || '',
    /** Shared key for Maps, Translate, and TTS (Cloud Console) */
    mapsApiKey: process.env.GOOGLE_API_KEY || '',
    translateApiKey: process.env.GOOGLE_API_KEY || '',
    ttsApiKey: process.env.GOOGLE_API_KEY || ''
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
