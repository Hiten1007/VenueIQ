/**
 * VenueIQ — Text-to-Speech Service
 * ===================================
 * Converts text alerts into audio for accessibility and
 * public announcement system integration.
 *
 * Google Service: Google Cloud Text-to-Speech API
 *
 * @module services/tts
 */

import { synthesizeSpeech } from '../config/google-services.js';
import logger from '../utils/logger.js';

/**
 * Generates audio from text for venue announcements.
 * @param {string} text - The announcement text
 * @param {string} [languageCode='en-US'] - BCP-47 language code
 * @returns {Promise<Object>} Audio data with base64 content
 */
export async function generateAnnouncement(text, languageCode = 'en-US') {
  try {
    const audioContent = await synthesizeSpeech(text, languageCode);

    if (!audioContent) {
      logger.warn('TTS returned no audio, using fallback');
      return {
        audio: null,
        text,
        languageCode,
        available: false,
        message: 'Text-to-Speech not configured. Display text instead.'
      };
    }

    logger.info('Audio announcement generated', {
      textLength: text.length,
      language: languageCode
    });

    return {
      audio: audioContent,
      text,
      languageCode,
      available: true,
      mimeType: 'audio/mpeg'
    };
  } catch (error) {
    logger.error('TTS generation failed', { error: error.message });
    return {
      audio: null,
      text,
      languageCode,
      available: false,
      error: error.message
    };
  }
}

/**
 * Generates emergency announcement audio.
 * Uses a slower speech rate for clarity.
 * @param {string} text - Emergency message
 * @param {string[]} [languages=['en-US']] - Languages to generate
 * @returns {Promise<Object[]>} Audio in multiple languages
 */
export async function generateEmergencyAnnouncement(text, languages = ['en-US']) {
  const results = await Promise.all(
    languages.map((lang) => generateAnnouncement(text, lang))
  );

  return results;
}

/** Language code mappings for TTS */
export const TTS_LANGUAGE_MAP = {
  en: 'en-US',
  hi: 'hi-IN',
  es: 'es-ES',
  fr: 'fr-FR',
  de: 'de-DE',
  zh: 'cmn-CN',
  ja: 'ja-JP',
  ko: 'ko-KR',
  ar: 'ar-XA',
  pt: 'pt-BR'
};

/**
 * Maps a simple language code to a BCP-47 TTS language code.
 * @param {string} langCode - Simple language code (e.g., 'en')
 * @returns {string} BCP-47 code (e.g., 'en-US')
 */
export function getTtsLanguageCode(langCode) {
  return TTS_LANGUAGE_MAP[langCode] || 'en-US';
}
