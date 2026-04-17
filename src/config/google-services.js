/**
 * VenueIQ — Google Services Initialization
 * ==========================================
 * Centralized initialization for all Google Cloud services.
 * Each service is lazily initialized and cached.
 *
 * @module config/google-services
 */

import { GoogleGenerativeAI } from '@google/generative-ai';
import config from './index.js';

/** @type {GoogleGenerativeAI|null} Cached Gemini client */
let geminiClient = null;

/**
 * Returns the initialized Google Generative AI client.
 * Implements lazy initialization pattern for efficiency.
 * @returns {GoogleGenerativeAI} The Gemini AI client
 */
export function getGeminiClient() {
  if (!geminiClient && config.google.geminiApiKey) {
    geminiClient = new GoogleGenerativeAI(config.google.geminiApiKey);
  }
  return geminiClient;
}

/**
 * Returns a configured Gemini generative model.
 * @param {string} [modelName='gemini-2.0-flash'] - The model variant to use
 * @returns {import('@google/generative-ai').GenerativeModel} The model instance
 */
export function getGeminiModel(modelName = 'gemini-2.0-flash') {
  const client = getGeminiClient();
  if (!client) {
    throw new Error('Gemini API key not configured. Set GEMINI_API_KEY in .env');
  }
  return client.getGenerativeModel({ model: modelName });
}

/**
 * Calls the Google Cloud Translation API via REST.
 * @param {string} text - Text to translate
 * @param {string} targetLang - Target language code (e.g., 'hi', 'es')
 * @param {string} [sourceLang='en'] - Source language code
 * @returns {Promise<string>} Translated text
 */
export async function translateText(text, targetLang, sourceLang = 'en') {
  const apiKey = config.google.translateApiKey;
  if (!apiKey) {
    return text; // Graceful fallback — return original text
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
    console.error(`Translation API error: ${response.status}`);
    return text;
  }

  const data = await response.json();
  return data.data.translations[0].translatedText;
}

/**
 * Calls the Google Cloud Text-to-Speech API via REST.
 * @param {string} text - Text to synthesize
 * @param {string} [languageCode='en-US'] - BCP-47 language code
 * @returns {Promise<string|null>} Base64-encoded audio content or null
 */
export async function synthesizeSpeech(text, languageCode = 'en-US') {
  const apiKey = config.google.ttsApiKey;
  if (!apiKey) {
    return null; // Graceful fallback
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
    console.error(`TTS API error: ${response.status}`);
    return null;
  }

  const data = await response.json();
  return data.audioContent;
}
