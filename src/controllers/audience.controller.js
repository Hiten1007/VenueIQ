/**
 * VenueIQ — Audience Controller
 * ================================
 * REST API endpoints for the attendee-facing mobile portal.
 * All endpoints are anonymous (no auth required) and rate-limited.
 *
 * @module controllers/audience
 */

import { Router } from 'express';
import * as audienceService from '../services/audience.service.js';
import * as crowdEngine from '../services/crowd-engine.service.js';
import * as prediction from '../services/prediction.service.js';
import { validateAudienceCheckin, validateAudienceReport } from '../middleware/validation.middleware.js';
import { standardLimiter } from '../middleware/rate-limiter.middleware.js';
import { VALID_ZONE_CATEGORIES, Limits } from '../utils/constants.js';

const router = Router();

/**
 * POST /api/audience/checkin
 * Registers or updates an attendee's zone location.
 * Called when attendee scans a QR code or selects a zone.
 */
router.post('/checkin', standardLimiter, validateAudienceCheckin, (req, res) => {
  const { sessionId, zoneId, language = 'en' } = req.body;
  const result = audienceService.checkIn(sessionId, parseInt(zoneId, 10), language);

  if (!result.success) {
    return res.status(400).json({ error: result.error });
  }

  res.json({ ...result, timestamp: Date.now() });
});

/**
 * POST /api/audience/checkout
 * Removes an attendee from tracking (page close).
 * Uses navigator.sendBeacon on the frontend for reliability.
 */
router.post('/checkout', (req, res) => {
  const { sessionId } = req.body;
  const result = audienceService.checkOut(sessionId);
  res.json({ ...result, timestamp: Date.now() });
});

/**
 * POST /api/audience/report
 * Submits a crowd condition report from an attendee.
 * Conditions: "queue_slow", "area_packed", "all_clear"
 */
router.post('/report', standardLimiter, validateAudienceReport, (req, res) => {
  const { sessionId, zoneId, condition } = req.body;
  const result = audienceService.submitReport(sessionId, parseInt(zoneId, 10), condition);

  if (!result.success) {
    return res.status(429).json({ error: result.error });
  }

  res.json({ ...result, timestamp: Date.now() });
});

/**
 * GET /api/audience/waits
 * Returns live wait times and crowd levels for all zones.
 * Primary data source for the attendee portal.
 */
router.get('/waits', (req, res) => {
  const zones = crowdEngine.getZones();
  const waitTimes = audienceService.getWaitTimes(zones);
  res.json({
    zones: waitTimes,
    totalTracked: audienceService.getTotalAttendees(),
    timestamp: Date.now()
  });
});

/**
 * GET /api/audience/best-option?type=food|restroom|exit
 * Returns the least congested zone of the requested category.
 */
router.get('/best-option', (req, res) => {
  const { type } = req.query;

  if (!type || !VALID_ZONE_CATEGORIES.includes(type)) {
    return res.status(400).json({
      error: 'Invalid type parameter',
      validTypes: VALID_ZONE_CATEGORIES
    });
  }

  const zones = crowdEngine.getZones();
  const best = audienceService.getBestOption(zones, type);

  if (!best) {
    return res.status(404).json({ error: `No zones found for category: ${type}` });
  }

  res.json({ recommendation: best, timestamp: Date.now() });
});

/**
 * GET /api/audience/zone-info?zoneId=3
 * Returns detailed info for a specific zone with prediction.
 * Used when attendee taps on a zone card.
 */
router.get('/zone-info', (req, res) => {
  const zoneId = parseInt(req.query.zoneId, 10);
  if (!zoneId || zoneId < 1 || zoneId > Limits.MAX_ZONE_ID) {
    return res.status(400).json({ error: `Valid zoneId required (1-${Limits.MAX_ZONE_ID})` });
  }

  const zone = crowdEngine.getZoneById(zoneId);
  if (!zone) {
    return res.status(404).json({ error: 'Zone not found' });
  }

  const pred = prediction.predictZoneDensity(zone);
  const bestTime = prediction.getBestTimeToVisit ? prediction.getBestTimeToVisit(zone) : null;
  const recentReports = audienceService.getRecentReports(zoneId);

  res.json({
    zone: {
      id: zone.id,
      name: zone.name,
      category: zone.category || 'general',
      waitMinutes: zone.avgWaitMinutes,
      occupancy: zone.occupancy,
      riskLevel: zone.riskLevel,
      crowdLevel: zone.occupancy < 0.4 ? 'Quiet' : zone.occupancy < 0.65 ? 'Moderate' : zone.occupancy < 0.85 ? 'Busy' : 'Very Busy'
    },
    prediction: {
      predictedOccupancy: pred.predictedOccupancy,
      predictedRisk: pred.predictedRisk,
      trend: pred.trend,
      confidence: pred.confidence,
      bestTimeToVisit: bestTime
    },
    recentReports: recentReports.length,
    timestamp: Date.now()
  });
});

/**
 * GET /api/audience/pulse
 * Returns aggregated crowd sentiment from attendee reports.
 * Used by the operator dashboard to show crowd mood.
 */
router.get('/pulse', (req, res) => {
  const pulse = audienceService.getCrowdPulse();
  const total = audienceService.getTotalAttendees();
  res.json({ pulse, totalTracked: total, timestamp: Date.now() });
});

export default router;
