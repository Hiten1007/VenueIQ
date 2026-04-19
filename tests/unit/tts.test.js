/**
 * VenueIQ — Text-to-Speech Service Unit Tests
 * ===============================================
 * Tests for announcement generation, language mapping,
 * and graceful degradation when API is unavailable.
 */

import {
  generateAnnouncement,
  generateEmergencyAnnouncement,
  getTtsLanguageCode,
  TTS_LANGUAGE_MAP
} from '../../src/services/tts.service.js';

describe('Text-to-Speech Service', () => {
  describe('getTtsLanguageCode()', () => {
    test('should map English to en-US', () => {
      expect(getTtsLanguageCode('en')).toBe('en-US');
    });

    test('should map Hindi to hi-IN', () => {
      expect(getTtsLanguageCode('hi')).toBe('hi-IN');
    });

    test('should map Spanish to es-ES', () => {
      expect(getTtsLanguageCode('es')).toBe('es-ES');
    });

    test('should fall back to en-US for unknown codes', () => {
      expect(getTtsLanguageCode('xx')).toBe('en-US');
      expect(getTtsLanguageCode('')).toBe('en-US');
    });

    test('should handle all TTS_LANGUAGE_MAP entries', () => {
      Object.entries(TTS_LANGUAGE_MAP).forEach(([key, value]) => {
        expect(getTtsLanguageCode(key)).toBe(value);
      });
    });
  });

  describe('TTS_LANGUAGE_MAP', () => {
    test('should have at least 5 language mappings', () => {
      expect(Object.keys(TTS_LANGUAGE_MAP).length).toBeGreaterThanOrEqual(5);
    });

    test('all values should be BCP-47 format', () => {
      Object.values(TTS_LANGUAGE_MAP).forEach((code) => {
        // BCP-47: xx-XX or xxx-XX
        expect(code).toMatch(/^[a-z]{2,3}-[A-Z]{2}$/);
      });
    });

    test('keys should be simple 2-letter codes', () => {
      Object.keys(TTS_LANGUAGE_MAP).forEach((key) => {
        expect(key).toMatch(/^[a-z]{2}$/);
      });
    });
  });

  describe('generateAnnouncement()', () => {
    test('should return fallback when TTS API is not configured', async () => {
      const result = await generateAnnouncement('Test announcement');
      expect(result).toHaveProperty('text', 'Test announcement');
      expect(result).toHaveProperty('languageCode');
      // Without API key, should gracefully degrade
      if (!result.available) {
        expect(result.audio).toBeNull();
        expect(result.message).toBeDefined();
      }
    });

    test('should accept custom language code', async () => {
      const result = await generateAnnouncement('Test', 'hi-IN');
      expect(result.languageCode).toBe('hi-IN');
    });

    test('should default to en-US', async () => {
      const result = await generateAnnouncement('Test');
      expect(result.languageCode).toBe('en-US');
    });

    test('should always return text in the response', async () => {
      const result = await generateAnnouncement('Important venue alert');
      expect(result.text).toBe('Important venue alert');
    });
  });

  describe('generateEmergencyAnnouncement()', () => {
    test('should generate announcements for multiple languages', async () => {
      const results = await generateEmergencyAnnouncement(
        'Please evacuate calmly',
        ['en-US', 'hi-IN']
      );
      expect(results).toHaveLength(2);
      expect(results[0].languageCode).toBe('en-US');
      expect(results[1].languageCode).toBe('hi-IN');
    });

    test('should default to en-US only', async () => {
      const results = await generateEmergencyAnnouncement('Test alert');
      expect(results).toHaveLength(1);
      expect(results[0].languageCode).toBe('en-US');
    });

    test('each result should contain the source text', async () => {
      const msg = 'Emergency evacuation in progress';
      const results = await generateEmergencyAnnouncement(msg, ['en-US']);
      expect(results[0].text).toBe(msg);
    });
  });
});
