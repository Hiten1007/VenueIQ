/**
 * VenueIQ — Crowd Controller
 * =============================
 * REST API endpoints for crowd monitoring and management.
 *
 * Endpoints:
 * - GET  /api/crowd/zones       — Current state of all venue zones
 * - GET  /api/crowd/zone        — Details for a specific zone
 * - GET  /api/crowd/alerts      — Recent alert history
 * - GET  /api/crowd/predictions — Density predictions for all zones
 * - POST /api/crowd/action      — Apply a crowd management action
 * - GET  /api/crowd/heatmap     — Heatmap data for Google Maps
 *
 * @module controllers/crowd
 */

import { Router } from 'express';
import * as crowdEngine from '../services/crowd-engine.service.js';
import * as prediction from '../services/prediction.service.js';
import { validateZoneQuery } from '../middleware/validation.middleware.js';
import { VALID_ACTIONS, Limits } from '../utils/constants.js';
import logger from '../utils/logger.js';

const router = Router();

/**
 * GET /api/crowd/zones
 * Returns current state of all venue zones.
 */
router.get('/zones', (_req, res) => {
  const zones = crowdEngine.getZones();
  const summary = crowdEngine.generateSummary();
  res.json({ zones, summary, timestamp: Date.now() });
});

/**
 * GET /api/crowd/zone?zoneId=1
 * Returns details for a specific zone.
 */
router.get('/zone', validateZoneQuery, (req, res) => {
  const zoneId = parseInt(req.query.zoneId, 10);
  const zone = crowdEngine.getZoneById(zoneId);

  if (!zone) {
    return res.status(404).json({ error: 'Zone not found', zoneId });
  }

  const pred = prediction.predictZoneDensity(zone);
  res.json({ zone, prediction: pred, timestamp: Date.now() });
});

/**
 * GET /api/crowd/alerts
 * Returns recent alert history.
 */
router.get('/alerts', (req, res) => {
  const limit = Math.min(parseInt(req.query.limit, 10) || 20, 50);
  const alerts = crowdEngine.getAlertHistory(limit);
  res.json({ alerts, count: alerts.length, timestamp: Date.now() });
});

/**
 * GET /api/crowd/predictions
 * Returns density predictions for all zones.
 */
router.get('/predictions', (req, res) => {
  const minutes = Math.min(
    parseInt(req.query.minutes, 10) || 15,
    Limits.MAX_PREDICTION_MINUTES
  );
  const zones = crowdEngine.getZones();
  const predictions = prediction.predictAllZones(zones, minutes);
  const warnings = prediction.getEarlyWarnings(zones);

  res.json({ predictions, warnings, minutesAhead: minutes, timestamp: Date.now() });
});

/**
 * POST /api/crowd/action
 * Applies a crowd management action to a zone.
 */
router.post('/action', (req, res) => {
  const { zoneId, action } = req.body;

  if (!zoneId || !action) {
    return res.status(400).json({ error: 'zoneId and action are required' });
  }

  if (!VALID_ACTIONS.includes(action)) {
    return res.status(400).json({
      error: 'Invalid action',
      validActions: VALID_ACTIONS
    });
  }

  const result = crowdEngine.applyAction(parseInt(zoneId, 10), action);
  if (!result) {
    return res.status(404).json({ error: 'Zone not found' });
  }

  res.json({ zone: result, actionApplied: action, timestamp: Date.now() });
});

/**
 * GET /api/crowd/heatmap
 * Returns heatmap data for Google Maps visualization.
 */
router.get('/heatmap', (_req, res) => {
  // Dynamic import to avoid circular dependency
  import('../services/maps.service.js').then((mapsService) => {
    const zones = crowdEngine.getZones();
    const heatmapData = mapsService.generateHeatmapData(zones);
    res.json({ points: heatmapData, timestamp: Date.now() });
  }).catch((error) => {
    logger.error('Heatmap generation failed', { error: error.message });
    res.status(500).json({ error: 'Failed to generate heatmap data' });
  });
});

export default router;
