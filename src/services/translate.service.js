/**
 * VenueIQ — Translation Service
 * ================================
 * Provides multi-language support using Google Cloud Translation API.
 * Caches translations to minimize API calls and costs.
 *
 * Google Service: Google Cloud Translation API
 *
 * @module services/translate
 */

import { translateText } from '../config/google-services.js';
import { translationCache } from '../utils/cache.js';
import logger from '../utils/logger.js';

/** Supported languages with display names */
export const SUPPORTED_LANGUAGES = {
  en: 'English',
  hi: 'Hindi',
  es: 'Spanish',
  fr: 'French',
  de: 'German',
  zh: 'Chinese (Simplified)',
  ja: 'Japanese',
  ko: 'Korean',
  ar: 'Arabic',
  pt: 'Portuguese',
  ru: 'Russian',
  ta: 'Tamil',
  te: 'Telugu',
  bn: 'Bengali',
  mr: 'Marathi'
};

/**
 * Translates text with caching.
 * Returns original text if target language equals source.
 * @param {string} text - Text to translate
 * @param {string} targetLang - Target language code
 * @param {string} [sourceLang='en'] - Source language code
 * @returns {Promise<Object>} Translation result
 */
export async function translate(text, targetLang, sourceLang = 'en') {
  // Skip if same language
  if (targetLang === sourceLang) {
    return { text, translated: false, language: targetLang };
  }

  // Validate target language
  if (!SUPPORTED_LANGUAGES[targetLang]) {
    return { text, translated: false, language: targetLang, error: 'Unsupported language' };
  }

  // Check cache
  const cacheKey = `${sourceLang}_${targetLang}_${text.substring(0, 100)}`;
  const cached = translationCache.get(cacheKey);
  if (cached) {
    logger.debug('Translation served from cache', { targetLang });
    return { text: cached, translated: true, language: targetLang, fromCache: true };
  }

  try {
    const result = await translateText(text, targetLang, sourceLang);
    translationCache.set(cacheKey, result);
    return { text: result, translated: true, language: targetLang, fromCache: false };
  } catch (error) {
    logger.error('Translation failed', { error: error.message, targetLang });
    return { text, translated: false, language: targetLang, error: error.message };
  }
}

/**
 * Translates multiple texts in batch.
 * More efficient than individual calls.
 * @param {string[]} texts - Array of texts to translate
 * @param {string} targetLang - Target language code
 * @returns {Promise<Object[]>} Array of translation results
 */
export async function translateBatch(texts, targetLang) {
  return Promise.all(texts.map((text) => translate(text, targetLang)));
}

/**
 * Returns the list of supported languages.
 * @returns {Object} Language code → display name mapping
 */
export function getSupportedLanguages() {
  return { ...SUPPORTED_LANGUAGES };
}
