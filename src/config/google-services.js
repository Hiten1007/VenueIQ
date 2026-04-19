/**
 * VenueIQ — Google Services Initialization
 * ==========================================
 * Centralized initialization for all Google Cloud services.
 * Each service is lazily initialized and cached.
 *
 * Services integrated:
 * - Google Gemini (Generative AI) — AI assistant
 * - Google Cloud Translation API — Multi-language support
 * - Google Cloud Text-to-Speech API — Audio announcements
 *
 * @module config/google-services
 */

import { GoogleGenerativeAI } from '@google/generative-ai';
import config from './index.js';
import logger from '../utils/logger.js';
import { ExternalServiceError } from '../utils/errors.js';

/** @type {GoogleGenerativeAI|null} Cached Gemini client instance */
let geminiClient = null;

/**
 * Returns the initialized Google Generative AI client.
 * Implements lazy initialization pattern — the client is only
 * created on first access and reused for subsequent calls.
 * @returns {GoogleGenerativeAI|null} The Gemini AI client or null if not configured
 */
export function getGeminiClient() {
  if (!geminiClient && config.google.geminiApiKey) {
    geminiClient = new GoogleGenerativeAI(config.google.geminiApiKey);
    logger.info('Gemini AI client initialized');
  }
  return geminiClient;
}

/**
 * Returns a configured Gemini generative model instance.
 * @param {string} [modelName='gemini-2.0-flash'] - The model variant to use
 * @returns {import('@google/generative-ai').GenerativeModel} The model instance
 * @throws {ExternalServiceError} If the API key is not configured
 */
export function getGeminiModel(modelName = 'gemini-2.0-flash') {
  const client = getGeminiClient();
  if (!client) {
    throw new ExternalServiceError(
      'Gemini AI',
      'API key not configured. Set GEMINI_API_KEY in .env'
    );
  }
  return client.getGenerativeModel({ model: modelName });
}

/**
 * Calls the Google Cloud Translation API via REST.
 * Returns the original text as a graceful fallback when the API key
 * is missing or the request fails.
 * @param {string} text - Text to translate
 * @param {string} targetLang - Target language code (e.g., 'hi', 'es')
 * @param {string} [sourceLang='en'] - Source language code
 * @returns {Promise<string>} Translated text (or original on failure)
 */
export async function translateText(text, targetLang, sourceLang = 'en') {
  const apiKey = config.google.translateApiKey;
  if (!apiKey) {
    logger.warn('Translation API key not configured — returning original text');
    return text;
  }

  const url = `https://translation.googleapis.com/language/translate/v2?key=${apiKey}`;

  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      q: text,
      source: sourceLang,
      target: targetLang,
      format: 'text'
    })
  });

  if (!response.ok) {
    logger.error('Translation API request failed', {
      status: response.status,
      targetLang
    });
    return text;
  }

  const data = await response.json();
  return data.data.translations[0].translatedText;
}

/**
 * Calls the Google Cloud Text-to-Speech API via REST.
 * Returns null as a graceful fallback when the API key
 * is missing or the request fails.
 * @param {string} text - Text to synthesize into speech
 * @param {string} [languageCode='en-US'] - BCP-47 language code
 * @returns {Promise<string|null>} Base64-encoded audio content, or null on failure
 */
export async function synthesizeSpeech(text, languageCode = 'en-US') {
  const apiKey = config.google.ttsApiKey;
  if (!apiKey) {
    logger.warn('TTS API key not configured — returning null');
    return null;
  }

  const url = `https://texttospeech.googleapis.com/v1/text:synthesize?key=${apiKey}`;

  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      input: { text },
      voice: { languageCode, ssmlGender: 'NEUTRAL' },
      audioConfig: { audioEncoding: 'MP3' }
    })
  });

  if (!response.ok) {
    logger.error('TTS API request failed', {
      status: response.status,
      languageCode
    });
    return null;
  }

  const data = await response.json();
  return data.audioContent;
}
