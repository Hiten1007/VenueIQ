/**
 * VenueIQ — Application Constants
 * ==================================
 * Centralized, frozen constant definitions used across the application.
 * Eliminates magic numbers and strings — improves maintainability
 * and makes the codebase self-documenting.
 *
 * @module utils/constants
 */

/**
 * Deep-freezes an object to prevent mutation at runtime.
 * Inlined here to avoid circular dependency with helpers.js.
 * @param {Object} obj - Object to freeze
 * @returns {Object} Frozen object
 */
function deepFreeze(obj) {
  Object.freeze(obj);
  Object.getOwnPropertyNames(obj).forEach((prop) => {
    const value = obj[prop];
    if (value && typeof value === 'object' && !Object.isFrozen(value)) {
      deepFreeze(value);
    }
  });
  return obj;
}
// ─── Risk Levels ─────────────────────────────────
/** @enum {string} Risk classification levels */
export const RiskLevel = deepFreeze({
  SAFE: 'SAFE',
  MODERATE: 'MODERATE',
  HIGH: 'HIGH',
  CRITICAL: 'CRITICAL'
});

/** Ordered severity mapping for risk level comparison */
export const RISK_SEVERITY = deepFreeze({
  [RiskLevel.SAFE]: 0,
  [RiskLevel.MODERATE]: 1,
  [RiskLevel.HIGH]: 2,
  [RiskLevel.CRITICAL]: 3
});

// ─── Crowd Conditions ────────────────────────────
/** @enum {string} Attendee-reported crowd conditions */
export const CrowdCondition = deepFreeze({
  QUEUE_SLOW: 'queue_slow',
  AREA_PACKED: 'area_packed',
  ALL_CLEAR: 'all_clear'
});

/** Valid condition values as an array for validation */
export const VALID_CONDITIONS = Object.freeze(
  Object.values(CrowdCondition)
);

// ─── Crowd Sentiment Labels ─────────────────────
/** @enum {string} Derived sentiment from crowd reports */
export const CrowdSentiment = deepFreeze({
  POSITIVE: 'positive',
  WARNING: 'warning',
  NEGATIVE: 'negative'
});

// ─── Trend Directions ────────────────────────────
/** @enum {string} Trend direction for predictions */
export const TrendDirection = deepFreeze({
  RISING: 'RISING',
  STABLE: 'STABLE',
  FALLING: 'FALLING'
});

// ─── Zone Categories ─────────────────────────────
/** @enum {string} Venue zone categories */
export const ZoneCategory = deepFreeze({
  ENTRANCE: 'entrance',
  EXIT: 'exit',
  FOOD: 'food',
  RESTROOM: 'restroom',
  SEATING: 'seating',
  VIP: 'vip'
});

/** Valid zone categories as array */
export const VALID_ZONE_CATEGORIES = Object.freeze(
  Object.values(ZoneCategory)
);

// ─── User Roles ──────────────────────────────────
/** @enum {string} Operator authentication roles */
export const UserRole = deepFreeze({
  ADMIN: 'admin',
  OPERATOR: 'operator',
  VIEWER: 'viewer'
});

/** Valid role values as array */
export const VALID_ROLES = Object.freeze(
  Object.values(UserRole)
);

// ─── Crowd Action Types ─────────────────────────
/** @enum {string} Allowed crowd management actions */
export const CrowdAction = deepFreeze({
  REDIRECT: 'redirect',
  RESTRICT: 'restrict',
  DEPLOY_STAFF: 'deploy_staff'
});

/** Valid actions as array */
export const VALID_ACTIONS = Object.freeze(
  Object.values(CrowdAction)
);

// ─── WebSocket Message Types ─────────────────────
/** @enum {string} WebSocket protocol message types */
export const WSMessageType = deepFreeze({
  INITIAL_STATE: 'INITIAL_STATE',
  CROWD_UPDATE: 'CROWD_UPDATE',
  EMERGENCY_ALERT: 'EMERGENCY_ALERT'
});

// ─── Timing Constants ────────────────────────────
/** Timing-related constants (in milliseconds) */
export const Timing = deepFreeze({
  /** Session staleness threshold (30 minutes) */
  STALE_SESSION_MS: 30 * 60 * 1000,

  /** Report time window for crowd pulse (10 minutes) */
  REPORT_WINDOW_MS: 10 * 60 * 1000,

  /** Throttle interval for attendee reports (60 seconds) */
  REPORT_THROTTLE_MS: 60 * 1000,

  /** Stale session cleanup interval (60 seconds) */
  CLEANUP_INTERVAL_MS: 60 * 1000,

  /** Active alert age (5 minutes) */
  ACTIVE_ALERT_WINDOW_MS: 5 * 60 * 1000
});

// ─── Capacity Constants ──────────────────────────
/** Capacity and limit constants */
export const Limits = deepFreeze({
  /** Maximum reports stored in memory */
  MAX_REPORTS: 500,

  /** Maximum alerts stored in history */
  MAX_ALERT_HISTORY: 100,

  /** Maximum inflow history data points per zone */
  MAX_INFLOW_HISTORY: 10,

  /** Maximum prediction horizon (minutes) */
  MAX_PREDICTION_MINUTES: 60,

  /** Maximum zone ID */
  MAX_ZONE_ID: 20,

  /** Minimum session ID length */
  MIN_SESSION_ID_LENGTH: 10,

  /** Maximum WebSocket reconnection attempts */
  MAX_WS_RECONNECT: 10
});

// ─── HTTP Status Codes ───────────────────────────
/** Commonly used HTTP status codes */
export const HttpStatus = deepFreeze({
  OK: 200,
  BAD_REQUEST: 400,
  UNAUTHORIZED: 401,
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  TOO_MANY_REQUESTS: 429,
  INTERNAL_ERROR: 500,
  BAD_GATEWAY: 502
});
