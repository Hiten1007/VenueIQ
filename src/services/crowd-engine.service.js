/**
 * VenueIQ — Crowd Engine Service
 * ================================
 * Core simulation and analysis engine for crowd dynamics.
 * Monitors density, flow rates, and queue lengths across venue zones.
 * Implements a closed-loop control system:
 *   Input → Analysis → Decision → Feedback
 *
 * @module services/crowd-engine
 */

import config from '../config/index.js';
import { calculateOccupancy, classifyRisk, randomInt, generateId } from '../utils/helpers.js';
import logger from '../utils/logger.js';
import {
  RiskLevel,
  RISK_SEVERITY,
  CrowdAction,
  Limits,
  Timing
} from '../utils/constants.js';

/**
 * @typedef {Object} ZoneState
 * @property {number} id - Zone identifier
 * @property {string} name - Human-readable zone name
 * @property {number} currentCount - Current occupancy count
 * @property {number} maxCapacity - Maximum capacity
 * @property {number} occupancy - Occupancy ratio (0–1)
 * @property {string} riskLevel - SAFE | MODERATE | HIGH | CRITICAL
 * @property {number} inflow - People entering per minute
 * @property {number} outflow - People leaving per minute
 * @property {number} netFlow - Net flow rate (inflow - outflow)
 * @property {number} queueLength - Estimated queue length at entry
 * @property {number} avgWaitMinutes - Average wait time in minutes
 * @property {number[]} inflowHistory - Last N inflow readings
 * @property {{lat: number, lng: number}} coordinates - Zone map coordinates
 */

/** @type {ZoneState[]} Current state of all venue zones */
let zones = [];

/** @type {Object[]} Alert history log */
const alertHistory = [];

/** Zone configuration for a stadium venue */
export const ZONE_CONFIG = [
  { id: 1, name: 'Main Entrance (North)', category: 'entrance', maxCapacity: 400, lat: 28.6139, lng: 77.2090 },
  { id: 2, name: 'Main Entrance (South)', category: 'entrance', maxCapacity: 400, lat: 28.6129, lng: 77.2090 },
  { id: 3, name: 'Food Court A', category: 'food', maxCapacity: 300, lat: 28.6135, lng: 77.2095 },
  { id: 4, name: 'Food Court B', category: 'food', maxCapacity: 300, lat: 28.6133, lng: 77.2085 },
  { id: 5, name: 'Main Arena Floor', category: 'seating', maxCapacity: 600, lat: 28.6134, lng: 77.2090 },
  { id: 6, name: 'VIP Lounge', category: 'vip', maxCapacity: 150, lat: 28.6137, lng: 77.2088 },
  { id: 7, name: 'Restroom Block East', category: 'restroom', maxCapacity: 100, lat: 28.6136, lng: 77.2098 },
  { id: 8, name: 'Emergency Exit (West)', category: 'exit', maxCapacity: 250, lat: 28.6132, lng: 77.2082 }
];

/**
 * Initializes all venue zones with starting conditions.
 * Called once at application startup.
 * @returns {ZoneState[]} Initialized zone states
 */
export function initializeZones() {
  zones = ZONE_CONFIG.map((zoneConfig) => {
    const currentCount = randomInt(20, Math.floor(zoneConfig.maxCapacity * 0.6));
    const inflow = randomInt(5, 30);
    const outflow = randomInt(5, 25);

    return {
      id: zoneConfig.id,
      name: zoneConfig.name,
      category: zoneConfig.category,
      currentCount,
      maxCapacity: zoneConfig.maxCapacity,
      occupancy: calculateOccupancy(currentCount, zoneConfig.maxCapacity),
      riskLevel: RiskLevel.SAFE,
      inflow,
      outflow,
      netFlow: inflow - outflow,
      queueLength: randomInt(0, 15),
      avgWaitMinutes: randomInt(1, 10),
      inflowHistory: Array.from({ length: Limits.MAX_INFLOW_HISTORY }, () => randomInt(5, 30)),
      coordinates: { lat: zoneConfig.lat, lng: zoneConfig.lng },
      trackedAttendees: 0,
      crowdPulse: null
    };
  });

  // Classify initial risks
  zones.forEach((zone) => {
    zone.riskLevel = classifyRisk(zone.occupancy, config.venue.alertThresholds);
  });

  logger.info('Crowd engine initialized', { zoneCount: zones.length });
  return zones;
}

/**
 * Simulates one tick of crowd movement.
 * Updates all zones with new sensor readings and re-classifies risks.
 * @returns {Object} Updated state with zones, alerts, and summary
 */
export function simulateTick() {
  const newAlerts = [];

  zones.forEach((zone) => {
    // Simulate realistic crowd dynamics
    const inflowDelta = randomInt(-5, 8);
    const outflowDelta = randomInt(-5, 8);

    zone.inflow = Math.max(0, zone.inflow + inflowDelta);
    zone.outflow = Math.max(0, zone.outflow + outflowDelta);
    zone.netFlow = zone.inflow - zone.outflow;

    // Update count with bounds
    zone.currentCount = Math.max(
      0,
      Math.min(zone.maxCapacity, zone.currentCount + zone.netFlow)
    );

    // Recalculate derived metrics
    zone.occupancy = calculateOccupancy(zone.currentCount, zone.maxCapacity);

    const previousRisk = zone.riskLevel;
    zone.riskLevel = classifyRisk(zone.occupancy, config.venue.alertThresholds);

    // Update queue and wait time based on occupancy
    zone.queueLength = Math.round(zone.occupancy * 20);
    zone.avgWaitMinutes = Math.round(zone.occupancy * 15);

    // Track inflow history (keep last 10 readings)
    zone.inflowHistory.push(zone.inflow);
    if (zone.inflowHistory.length > Limits.MAX_INFLOW_HISTORY) {
      zone.inflowHistory.shift();
    }

    // Generate alert if risk level escalated
    if (
      riskSeverity(zone.riskLevel) > riskSeverity(previousRisk) &&
      riskSeverity(zone.riskLevel) >= 2
    ) {
      const alert = {
        id: generateId('alert'),
        timestamp: Date.now(),
        zoneId: zone.id,
        zoneName: zone.name,
        previousRisk,
        currentRisk: zone.riskLevel,
        occupancy: zone.occupancy,
        currentCount: zone.currentCount,
        maxCapacity: zone.maxCapacity,
        message: generateAlertMessage(zone),
        actions: generateActions(zone)
      };
      newAlerts.push(alert);
      alertHistory.push(alert);
    }
  });

  // Keep alert history manageable
  while (alertHistory.length > Limits.MAX_ALERT_HISTORY) {
    alertHistory.shift();
  }

  return {
    zones: zones.map((z) => ({ ...z })),
    alerts: newAlerts,
    summary: generateSummary()
  };
}

/**
 * Returns a numeric severity for risk level comparison.
 * @param {string} level - Risk level
 * @returns {number} Severity (0–3)
 */
export function riskSeverity(level) {
  return RISK_SEVERITY[level] ?? 0;
}

/**
 * Generates a human-readable alert message for a zone.
 * @param {ZoneState} zone - The zone that triggered the alert
 * @returns {string} Alert message
 */
export function generateAlertMessage(zone) {
  const pct = Math.round(zone.occupancy * 100);
  if (zone.riskLevel === RiskLevel.CRITICAL) {
    return `🚨 CRITICAL: ${zone.name} at ${pct}% capacity (${zone.currentCount}/${zone.maxCapacity}). Immediate action required.`;
  }
  return `⚠️ WARNING: ${zone.name} reached ${pct}% capacity. Consider redirecting traffic.`;
}

/**
 * Generates recommended actions for a high-risk zone.
 * @param {ZoneState} zone - The at-risk zone
 * @returns {string[]} List of recommended actions
 */
export function generateActions(zone) {
  const actions = [];
  const safeZones = zones
    .filter((z) => z.id !== zone.id && z.riskLevel === RiskLevel.SAFE)
    .map((z) => z.name);

  if (zone.riskLevel === RiskLevel.CRITICAL) {
    actions.push(`Deploy additional staff to ${zone.name}`);
    actions.push(`Activate overflow barriers at ${zone.name}`);
    if (safeZones.length > 0) {
      actions.push(`Redirect foot traffic to: ${safeZones.slice(0, 2).join(', ')}`);
    }
    actions.push('Consider temporarily restricting entry');
  } else if (zone.riskLevel === RiskLevel.HIGH) {
    actions.push(`Monitor ${zone.name} closely for next 5 minutes`);
    if (safeZones.length > 0) {
      actions.push(`Suggest attendees use: ${safeZones[0]}`);
    }
    actions.push('Prepare staff for potential crowd redistribution');
  }

  return actions;
}

/**
 * Generates an overall venue summary.
 * @returns {Object} Summary statistics
 */
export function generateSummary() {
  const total = zones.reduce((sum, z) => sum + z.currentCount, 0);
  const totalCapacity = zones.reduce((sum, z) => sum + z.maxCapacity, 0);
  const criticalCount = zones.filter((z) => z.riskLevel === RiskLevel.CRITICAL).length;
  const highCount = zones.filter((z) => z.riskLevel === RiskLevel.HIGH).length;
  const avgWait =
    zones.reduce((sum, z) => sum + z.avgWaitMinutes, 0) / zones.length;
  const totalTracked = zones.reduce((sum, z) => sum + (z.trackedAttendees || 0), 0);

  return {
    totalVisitors: total,
    totalCapacity,
    overallOccupancy: calculateOccupancy(total, totalCapacity),
    criticalZones: criticalCount,
    highRiskZones: highCount,
    avgWaitMinutes: Math.round(avgWait),
    activeAlerts: alertHistory.filter(
      (a) => Date.now() - a.timestamp < Timing.ACTIVE_ALERT_WINDOW_MS
    ).length,
    totalTrackedAttendees: totalTracked
  };
}

/**
 * Returns the current state of all zones.
 * @returns {ZoneState[]} Current zone states
 */
export function getZones() {
  return zones.map((z) => ({ ...z }));
}

/**
 * Returns a specific zone by ID.
 * @param {number} zoneId - Zone identifier
 * @returns {ZoneState|null} Zone state or null
 */
export function getZoneById(zoneId) {
  const zone = zones.find((z) => z.id === zoneId);
  return zone ? { ...zone } : null;
}

/**
 * Returns recent alert history.
 * @param {number} [limit=20] - Maximum alerts to return
 * @returns {Object[]} Recent alerts
 */
export function getAlertHistory(limit = 20) {
  return alertHistory.slice(-limit);
}

/**
 * Applies a crowd rebalancing action to a zone.
 * Simulates the effect of staff intervention.
 * @param {number} zoneId - Zone to rebalance
 * @param {string} action - Type of action ('redirect', 'restrict', 'deploy_staff')
 * @returns {Object|null} Updated zone state or null
 */
export function applyAction(zoneId, action) {
  const zone = zones.find((z) => z.id === zoneId);
  if (!zone) return null;

  switch (action) {
    case CrowdAction.REDIRECT:
      zone.inflow = Math.max(0, zone.inflow - 10);
      zone.currentCount = Math.max(0, zone.currentCount - 15);
      break;
    case CrowdAction.RESTRICT:
      zone.inflow = Math.max(0, Math.floor(zone.inflow * 0.3));
      break;
    case CrowdAction.DEPLOY_STAFF:
      zone.outflow = Math.min(zone.outflow + 8, 40);
      zone.queueLength = Math.max(0, zone.queueLength - 5);
      break;
    default:
      return null;
  }

  zone.occupancy = calculateOccupancy(zone.currentCount, zone.maxCapacity);
  zone.riskLevel = classifyRisk(zone.occupancy, config.venue.alertThresholds);

  logger.info(`Action applied: ${action} on zone ${zone.name}`, {
    zoneId,
    newOccupancy: zone.occupancy,
    newRisk: zone.riskLevel
  });

  return { ...zone };
}

/**
 * Injects real attendee tracking data into zone states.
 * Called every simulation tick to merge audience data with simulation.
 * @param {Object<number, number>} zoneAttendees - Map of zoneId → tracked count
 * @param {Object} crowdPulse - Aggregated crowd sentiment per zone
 */
export function injectAudienceData(zoneAttendees, crowdPulse) {
  zones.forEach((zone) => {
    zone.trackedAttendees = zoneAttendees[zone.id] || 0;
    zone.crowdPulse = crowdPulse[zone.id] || null;
  });
}
