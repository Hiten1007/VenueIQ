/**
 * VenueIQ — Audience Service
 * ============================
 * Tracks anonymous attendee sessions and crowd condition reports.
 * No PII collected — sessions are identified by random UUIDs
 * generated on the attendee's browser.
 *
 * Data flows:
 *   Attendee check-in → zone attendee counts → crowd engine injection
 *   Attendee reports → crowd pulse → operator dashboard + AI context
 *
 * @module services/audience
 */

import logger from '../utils/logger.js';
import {
  CrowdCondition,
  CrowdSentiment,
  VALID_CONDITIONS as CONDITIONS_LIST,
  Timing,
  Limits
} from '../utils/constants.js';

/**
 * @typedef {Object} AttendeeSession
 * @property {string} sessionId - Random UUID from browser
 * @property {number} zoneId - Current zone (from QR code or manual pick)
 * @property {string} language - Preferred language code
 * @property {number} checkedInAt - Timestamp of initial check-in
 * @property {number} lastActiveAt - Timestamp of last interaction
 */

/**
 * @typedef {Object} ConditionReport
 * @property {string} sessionId - Reporter's session
 * @property {number} zoneId - Zone being reported on
 * @property {'queue_slow'|'area_packed'|'all_clear'} condition - Reported condition
 * @property {number} timestamp - When the report was submitted
 */

/** @type {Map<string, AttendeeSession>} Active attendee sessions */
const sessions = new Map();

/** @type {ConditionReport[]} Recent crowd condition reports */
const reports = [];

/** Maximum age for stale session cleanup */
const STALE_TIMEOUT_MS = Timing.STALE_SESSION_MS;

/** Maximum reports to keep in memory */
const MAX_REPORTS = Limits.MAX_REPORTS;

/** Maximum age for reports to be included in crowd pulse */
const REPORT_WINDOW_MS = Timing.REPORT_WINDOW_MS;

/** Valid condition values */
export const VALID_CONDITIONS = CONDITIONS_LIST;

/**
 * Registers or updates an attendee's zone location.
 * If the session already exists, updates the zone (attendee moved).
 * @param {string} sessionId - Browser-generated UUID
 * @param {number} zoneId - Zone ID from QR code or picker
 * @param {string} [language='en'] - Preferred language
 * @returns {Object} Check-in result with status
 */
export function checkIn(sessionId, zoneId, language = 'en') {
  if (!sessionId || typeof sessionId !== 'string' || sessionId.length < 10) {
    return { success: false, error: 'Invalid session ID' };
  }

  if (!Number.isInteger(zoneId) || zoneId < 1 || zoneId > 20) {
    return { success: false, error: 'Invalid zone ID' };
  }

  const now = Date.now();
  const existing = sessions.get(sessionId);

  if (existing) {
    const previousZone = existing.zoneId;
    existing.zoneId = zoneId;
    existing.lastActiveAt = now;
    existing.language = language;

    logger.debug('Attendee zone updated', { sessionId: sessionId.substring(0, 8), from: previousZone, to: zoneId });
    return { success: true, status: 'updated', previousZone, currentZone: zoneId };
  }

  sessions.set(sessionId, {
    sessionId,
    zoneId,
    language,
    checkedInAt: now,
    lastActiveAt: now
  });

  logger.info('Attendee checked in', { sessionId: sessionId.substring(0, 8), zoneId, totalSessions: sessions.size });
  return { success: true, status: 'checked_in', currentZone: zoneId };
}

/**
 * Removes an attendee session (page close / explicit checkout).
 * @param {string} sessionId - Session to remove
 * @returns {Object} Checkout result
 */
export function checkOut(sessionId) {
  if (!sessionId) {
    return { success: false, error: 'Session ID required' };
  }

  const existed = sessions.delete(sessionId);
  if (existed) {
    logger.debug('Attendee checked out', { sessionId: sessionId.substring(0, 8), remaining: sessions.size });
  }
  return { success: true, removed: existed };
}

/**
 * Submits a crowd condition report from an attendee.
 * Throttled: same session can only report once per 60 seconds per zone.
 * @param {string} sessionId - Reporter's session
 * @param {number} zoneId - Zone being reported on
 * @param {string} condition - One of VALID_CONDITIONS
 * @returns {Object} Report result
 */
export function submitReport(sessionId, zoneId, condition) {
  if (!sessionId || !Number.isInteger(zoneId) || zoneId < 1) {
    return { success: false, error: 'Invalid session or zone' };
  }

  if (!VALID_CONDITIONS.includes(condition)) {
    return { success: false, error: `Invalid condition. Must be one of: ${VALID_CONDITIONS.join(', ')}` };
  }

  // Throttle: prevent spam from same session + zone within 60 seconds
  const now = Date.now();
  const recentFromSame = reports.find(
    (r) => r.sessionId === sessionId && r.zoneId === zoneId && (now - r.timestamp) < Timing.REPORT_THROTTLE_MS
  );

  if (recentFromSame) {
    return { success: false, error: 'Please wait before reporting again' };
  }

  const report = { sessionId, zoneId, condition, timestamp: now };
  reports.push(report);

  // Trim reports if exceeding limit
  while (reports.length > MAX_REPORTS) {
    reports.shift();
  }

  // Update session's lastActiveAt
  const session = sessions.get(sessionId);
  if (session) {
    session.lastActiveAt = now;
  }

  logger.info('Crowd report submitted', { zoneId, condition, totalReports: reports.length });
  return { success: true, report };
}

/**
 * Returns the count of tracked attendees per zone.
 * @returns {Object<number, number>} Map of zoneId → attendee count
 */
export function getZoneAttendeeCount() {
  const counts = {};
  for (const session of sessions.values()) {
    counts[session.zoneId] = (counts[session.zoneId] || 0) + 1;
  }
  return counts;
}

/**
 * Returns the total number of active attendee sessions.
 * @returns {number} Total tracked attendees
 */
export function getTotalAttendees() {
  return sessions.size;
}

/**
 * Returns recent condition reports for a specific zone.
 * Only includes reports from the last REPORT_WINDOW_MS.
 * @param {number} zoneId - Zone to get reports for
 * @param {number} [windowMs=REPORT_WINDOW_MS] - Time window in ms
 * @returns {ConditionReport[]} Recent reports
 */
export function getRecentReports(zoneId, windowMs = REPORT_WINDOW_MS) {
  const cutoff = Date.now() - windowMs;
  return reports.filter((r) => r.zoneId === zoneId && r.timestamp > cutoff);
}

/**
 * Aggregates crowd sentiment per zone from recent reports.
 * Returns a "pulse" object showing the dominant condition and report counts.
 * @returns {Object<number, Object>} Map of zoneId → pulse data
 */
export function getCrowdPulse() {
  const cutoff = Date.now() - REPORT_WINDOW_MS;
  const recentReports = reports.filter((r) => r.timestamp > cutoff);

  const pulse = {};

  recentReports.forEach((r) => {
    if (!pulse[r.zoneId]) {
      pulse[r.zoneId] = { queue_slow: 0, area_packed: 0, all_clear: 0, total: 0 };
    }
    pulse[r.zoneId][r.condition]++;
    pulse[r.zoneId].total++;
  });

  // Determine dominant condition per zone
  for (const [zoneId, counts] of Object.entries(pulse)) {
    const { queue_slow, area_packed, all_clear } = counts;
    if (area_packed >= queue_slow && area_packed >= all_clear) {
      pulse[zoneId].dominant = CrowdCondition.AREA_PACKED;
      pulse[zoneId].sentiment = CrowdSentiment.NEGATIVE;
    } else if (queue_slow >= all_clear) {
      pulse[zoneId].dominant = CrowdCondition.QUEUE_SLOW;
      pulse[zoneId].sentiment = CrowdSentiment.WARNING;
    } else {
      pulse[zoneId].dominant = CrowdCondition.ALL_CLEAR;
      pulse[zoneId].sentiment = CrowdSentiment.POSITIVE;
    }
  }

  return pulse;
}

/**
 * Removes sessions that have been inactive for longer than STALE_TIMEOUT_MS.
 * Should be called on a recurring interval.
 * @returns {number} Number of sessions removed
 */
export function cleanupStale() {
  const cutoff = Date.now() - STALE_TIMEOUT_MS;
  let removed = 0;

  for (const [sessionId, session] of sessions.entries()) {
    if (session.lastActiveAt < cutoff) {
      sessions.delete(sessionId);
      removed++;
    }
  }

  // Also clean old reports
  const reportCutoff = Date.now() - REPORT_WINDOW_MS * 3; // Keep reports for 30 min
  while (reports.length > 0 && reports[0].timestamp < reportCutoff) {
    reports.shift();
  }

  if (removed > 0) {
    logger.info('Stale sessions cleaned', { removed, remaining: sessions.size });
  }

  return removed;
}

/**
 * Returns live wait time data for all zones.
 * Combines crowd engine data with audience reports.
 * @param {Object[]} zones - Current zone states from crowd engine
 * @returns {Object[]} Wait time data for each zone
 */
export function getWaitTimes(zones) {
  const attendeeCounts = getZoneAttendeeCount();
  const pulse = getCrowdPulse();

  return zones.map((zone) => {
    const zonePulse = pulse[zone.id];
    let adjustedWait = zone.avgWaitMinutes;

    // If attendees report queues are slow, bump the wait estimate
    if (zonePulse) {
      if (zonePulse.dominant === 'area_packed') {
        adjustedWait = Math.max(adjustedWait, Math.round(adjustedWait * 1.3));
      } else if (zonePulse.dominant === 'all_clear') {
        adjustedWait = Math.max(1, Math.round(adjustedWait * 0.7));
      }
    }

    return {
      zoneId: zone.id,
      zoneName: zone.name,
      category: zone.category || 'general',
      waitMinutes: adjustedWait,
      crowdLevel: getCrowdLabel(zone.occupancy),
      occupancy: zone.occupancy,
      riskLevel: zone.riskLevel,
      trackedAttendees: attendeeCounts[zone.id] || 0,
      pulse: zonePulse || null
    };
  });
}

/**
 * Returns a human-friendly crowd level label.
 * @param {number} occupancy - Occupancy ratio (0–1)
 * @returns {string} Crowd level label
 */
function getCrowdLabel(occupancy) {
  if (occupancy < 0.4) return 'Quiet';
  if (occupancy < 0.65) return 'Moderate';
  if (occupancy < 0.85) return 'Busy';
  return 'Very Busy';
}

/**
 * Finds the best (least congested) zone of a given category.
 * @param {Object[]} zones - Current zone states
 * @param {string} category - Zone category to search
 * @returns {Object|null} Best zone recommendation or null
 */
export function getBestOption(zones, category) {
  const matching = zones.filter((z) => z.category === category);
  if (matching.length === 0) return null;

  // Sort by occupancy ascending (least crowded first)
  matching.sort((a, b) => a.occupancy - b.occupancy);
  const best = matching[0];
  const pulse = getCrowdPulse();

  return {
    zoneId: best.id,
    zoneName: best.name,
    category,
    waitMinutes: best.avgWaitMinutes,
    occupancy: best.occupancy,
    crowdLevel: getCrowdLabel(best.occupancy),
    riskLevel: best.riskLevel,
    pulse: pulse[best.id] || null,
    alternatives: matching.slice(1).map((z) => ({
      zoneId: z.id,
      zoneName: z.name,
      waitMinutes: z.avgWaitMinutes,
      occupancy: z.occupancy,
      crowdLevel: getCrowdLabel(z.occupancy)
    }))
  };
}
