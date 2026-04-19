/**
 * VenueIQ — Input Validation Middleware
 * =======================================
 * Validates and sanitizes all incoming request data.
 * Uses express-validator for declarative validation rules.
 *
 * @module middleware/validation
 */

import { body, query, validationResult } from 'express-validator';
import { VALID_CONDITIONS, Limits } from '../utils/constants.js';

/**
 * Processes validation results and returns 400 with details if invalid.
 * @param {import('express').Request} req
 * @param {import('express').Response} res
 * @param {Function} next
 */
function handleValidationErrors(req, res, next) {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      error: 'Validation failed',
      details: errors.array().map((err) => ({
        field: err.path,
        message: err.msg,
        value: err.value
      }))
    });
  }
  next();
}

/**
 * Validation rules for the AI chat endpoint.
 * Ensures the prompt is a non-empty string under 1000 chars.
 */
export const validateChatInput = [
  body('prompt')
    .trim()
    .isString()
    .withMessage('Prompt must be a string')
    .isLength({ min: 1, max: 1000 })
    .withMessage('Prompt must be between 1 and 1000 characters')
    .escape(),
  body('context')
    .optional()
    .isObject()
    .withMessage('Context must be an object'),
  handleValidationErrors
];

/**
 * Validation rules for translation requests.
 */
export const validateTranslation = [
  body('text')
    .trim()
    .isString()
    .withMessage('Text must be a string')
    .isLength({ min: 1, max: 5000 })
    .withMessage('Text must be between 1 and 5000 characters'),
  body('targetLang')
    .trim()
    .isString()
    .isLength({ min: 2, max: 5 })
    .withMessage('Target language code must be 2–5 characters (e.g., "hi", "es")'),
  handleValidationErrors
];

/**
 * Validation rules for zone queries.
 */
export const validateZoneQuery = [
  query('zoneId')
    .optional()
    .isInt({ min: 1, max: Limits.MAX_ZONE_ID })
    .withMessage(`Zone ID must be an integer between 1 and ${Limits.MAX_ZONE_ID}`),
  handleValidationErrors
];

/**
 * Validation rules for TTS requests.
 */
export const validateTtsInput = [
  body('text')
    .trim()
    .isString()
    .isLength({ min: 1, max: 500 })
    .withMessage('Text must be between 1 and 500 characters'),
  body('languageCode')
    .optional()
    .trim()
    .matches(/^[a-z]{2}(-[A-Z]{2})?$/)
    .withMessage('Language code must be BCP-47 format (e.g., "en-US")'),
  handleValidationErrors
];

/**
 * Validation rules for audience check-in requests.
 */
export const validateAudienceCheckin = [
  body('sessionId')
    .trim()
    .isString()
    .isLength({ min: 10, max: 50 })
    .withMessage('Session ID must be 10–50 characters'),
  body('zoneId')
    .isInt({ min: 1, max: Limits.MAX_ZONE_ID })
    .withMessage(`Zone ID must be an integer between 1 and ${Limits.MAX_ZONE_ID}`),
  body('language')
    .optional()
    .trim()
    .isString()
    .isLength({ min: 2, max: 5 })
    .withMessage('Language code must be 2–5 characters'),
  handleValidationErrors
];

/**
 * Validation rules for audience condition report requests.
 */
export const validateAudienceReport = [
  body('sessionId')
    .trim()
    .isString()
    .isLength({ min: 10, max: 50 })
    .withMessage('Session ID must be 10–50 characters'),
  body('zoneId')
    .isInt({ min: 1, max: Limits.MAX_ZONE_ID })
    .withMessage(`Zone ID must be an integer between 1 and ${Limits.MAX_ZONE_ID}`),
  body('condition')
    .trim()
    .isString()
    .isIn(VALID_CONDITIONS)
    .withMessage(`Condition must be one of: ${VALID_CONDITIONS.join(', ')}`),
  handleValidationErrors
];

export { handleValidationErrors };
