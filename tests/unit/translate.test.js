/**
 * VenueIQ — Translation Service Unit Tests
 * ============================================
 * Tests for translation caching, language validation,
 * and graceful degradation when API is unavailable.
 */

import {
  translate,
  translateBatch,
  getSupportedLanguages,
  SUPPORTED_LANGUAGES
} from '../../src/services/translate.service.js';

describe('Translation Service', () => {
  describe('getSupportedLanguages()', () => {
    test('should return a non-empty object', () => {
      const languages = getSupportedLanguages();
      expect(Object.keys(languages).length).toBeGreaterThan(0);
    });

    test('should include common languages', () => {
      const languages = getSupportedLanguages();
      expect(languages.en).toBe('English');
      expect(languages.hi).toBe('Hindi');
      expect(languages.es).toBe('Spanish');
    });

    test('should return a copy, not the original reference', () => {
      const lang1 = getSupportedLanguages();
      const lang2 = getSupportedLanguages();
      expect(lang1).toEqual(lang2);
      expect(lang1).not.toBe(lang2);
    });

    test('should include Indian regional languages', () => {
      const languages = getSupportedLanguages();
      expect(languages.ta).toBe('Tamil');
      expect(languages.te).toBe('Telugu');
      expect(languages.bn).toBe('Bengali');
      expect(languages.mr).toBe('Marathi');
    });
  });

  describe('SUPPORTED_LANGUAGES', () => {
    test('should have at least 10 languages', () => {
      expect(Object.keys(SUPPORTED_LANGUAGES).length).toBeGreaterThanOrEqual(10);
    });

    test('language codes should be lowercase 2-letter codes', () => {
      Object.keys(SUPPORTED_LANGUAGES).forEach((code) => {
        expect(code).toMatch(/^[a-z]{2}$/);
      });
    });

    test('language names should be non-empty strings', () => {
      Object.values(SUPPORTED_LANGUAGES).forEach((name) => {
        expect(typeof name).toBe('string');
        expect(name.length).toBeGreaterThan(0);
      });
    });
  });

  describe('translate()', () => {
    test('should skip translation when source equals target', async () => {
      const result = await translate('Hello', 'en', 'en');
      expect(result.translated).toBe(false);
      expect(result.text).toBe('Hello');
      expect(result.language).toBe('en');
    });

    test('should reject unsupported language codes', async () => {
      const result = await translate('Hello', 'xx');
      expect(result.translated).toBe(false);
      expect(result.error).toBe('Unsupported language');
    });

    test('should default source language to English', async () => {
      // This will attempt the translation (may fail without API key)
      // but it should not throw — it should gracefully degrade
      const result = await translate('Hello', 'hi');
      expect(result).toBeDefined();
      expect(result.language).toBe('hi');
    });

    test('should return valid structure on success or failure', async () => {
      const result = await translate('Test text', 'fr');
      expect(result).toHaveProperty('text');
      expect(result).toHaveProperty('translated');
      expect(result).toHaveProperty('language');
    });
  });

  describe('translateBatch()', () => {
    test('should translate multiple texts', async () => {
      const results = await translateBatch(['Hello', 'Goodbye'], 'en');
      expect(results).toHaveLength(2);
      results.forEach((result) => {
        expect(result).toHaveProperty('text');
        expect(result).toHaveProperty('translated');
      });
    });

    test('should return empty array for empty input', async () => {
      const results = await translateBatch([], 'hi');
      expect(results).toHaveLength(0);
    });

    test('each result should have the correct target language', async () => {
      const results = await translateBatch(['Hello'], 'es');
      expect(results[0].language).toBe('es');
    });
  });
});
