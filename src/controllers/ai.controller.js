/**
 * VenueIQ — AI Controller
 * ==========================
 * REST API endpoints for Gemini AI chat and Text-to-Speech.
 *
 * Google Services: Gemini API, Cloud Text-to-Speech API
 *
 * @module controllers/ai
 */

import { Router } from 'express';
import * as geminiService from '../services/gemini.service.js';
import * as ttsService from '../services/tts.service.js';
import * as crowdEngine from '../services/crowd-engine.service.js';
import * as audienceService from '../services/audience.service.js';
import { validateChatInput, validateTtsInput } from '../middleware/validation.middleware.js';
import { aiLimiter } from '../middleware/rate-limiter.middleware.js';

const router = Router();

/**
 * POST /api/ai/chat
 * Sends a message to the Gemini AI assistant with venue context.
 * Supports ?mode=attendee for concierge persona.
 * Rate limited to prevent API abuse.
 */
router.post('/chat', aiLimiter, validateChatInput, async (req, res) => {
  try {
    const { prompt } = req.body;
    const mode = req.query.mode || 'operator';

    // Build real-time venue context
    const venueContext = {
      zones: crowdEngine.getZones(),
      summary: crowdEngine.generateSummary(),
      alerts: crowdEngine.getAlertHistory(5),
      crowdPulse: audienceService.getCrowdPulse()
    };

    const response = mode === 'attendee'
      ? await geminiService.chatAsAttendee(prompt, venueContext)
      : await geminiService.chat(prompt, venueContext);

    res.json({
      response: response.text,
      metadata: {
        timestamp: response.timestamp,
        fromCache: response.fromCache || false,
        fallback: response.fallback || false,
        tokensUsed: response.tokensUsed || 0,
        mode
      }
    });
  } catch (error) {
    res.status(500).json({
      error: 'AI service error',
      message: 'Failed to generate AI response. Please try again.'
    });
  }
});

/**
 * POST /api/ai/tts
 * Generates audio from text using Google Cloud Text-to-Speech.
 * Used for accessibility and venue announcements.
 */
router.post('/tts', aiLimiter, validateTtsInput, async (req, res) => {
  try {
    const { text, languageCode = 'en-US' } = req.body;
    const result = await ttsService.generateAnnouncement(text, languageCode);

    res.json(result);
  } catch (error) {
    res.status(500).json({
      error: 'TTS service error',
      message: 'Failed to generate audio.'
    });
  }
});

/**
 * POST /api/ai/emergency-announce
 * Generates emergency audio announcements in multiple languages.
 */
router.post('/emergency-announce', aiLimiter, async (req, res) => {
  try {
    const { text, languages = ['en-US', 'hi-IN'] } = req.body;

    if (!text || text.length > 500) {
      return res.status(400).json({ error: 'Text required (max 500 chars)' });
    }

    const results = await ttsService.generateEmergencyAnnouncement(text, languages);
    res.json({ announcements: results, timestamp: Date.now() });
  } catch (error) {
    res.status(500).json({ error: 'Emergency announcement generation failed' });
  }
});

export default router;
