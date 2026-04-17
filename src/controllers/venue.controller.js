/**
 * VenueIQ — Venue Controller
 * =============================
 * REST API endpoints for venue configuration, translation, and maps.
 *
 * Google Services: Google Maps Platform, Google Cloud Translation
 *
 * @module controllers/venue
 */

import { Router } from 'express';
import * as mapsService from '../services/maps.service.js';
import * as translateService from '../services/translate.service.js';
import { validateTranslation } from '../middleware/validation.middleware.js';
import { translationLimiter } from '../middleware/rate-limiter.middleware.js';

const router = Router();

/**
 * GET /api/venue/map-config
 * Returns the venue map configuration for Google Maps initialization.
 */
router.get('/map-config', (req, res) => {
  const mapConfig = mapsService.getVenueMapConfig();
  const apiKey = mapsService.getMapsApiKey();

  res.json({
    ...mapConfig,
    apiKey,
    timestamp: Date.now()
  });
});

/**
 * GET /api/venue/languages
 * Returns supported languages for translation.
 */
router.get('/languages', (req, res) => {
  const languages = translateService.getSupportedLanguages();
  res.json({ languages, count: Object.keys(languages).length });
});

/**
 * POST /api/venue/translate
 * Translates text to the target language using Google Cloud Translation API.
 */
router.post('/translate', translationLimiter, validateTranslation, async (req, res) => {
  try {
    const { text, targetLang, sourceLang = 'en' } = req.body;
    const result = await translateService.translate(text, targetLang, sourceLang);
    res.json(result);
  } catch (error) {
    res.status(500).json({
      error: 'Translation service error',
      message: 'Failed to translate text.'
    });
  }
});

/**
 * POST /api/venue/translate-batch
 * Translates multiple texts in a single request.
 */
router.post('/translate-batch', translationLimiter, async (req, res) => {
  try {
    const { texts, targetLang } = req.body;

    if (!Array.isArray(texts) || texts.length === 0 || texts.length > 20) {
      return res.status(400).json({ error: 'Provide 1–20 texts to translate' });
    }

    if (!targetLang) {
      return res.status(400).json({ error: 'targetLang is required' });
    }

    const results = await translateService.translateBatch(texts, targetLang);
    res.json({ translations: results, timestamp: Date.now() });
  } catch (error) {
    res.status(500).json({ error: 'Batch translation failed' });
  }
});

export default router;
