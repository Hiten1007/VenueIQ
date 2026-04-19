/**
 * VenueIQ — Gemini AI Service
 * ==============================
 * Integrates Google Gemini API for intelligent venue management.
 * Provides natural language interaction for venue operators.
 *
 * Google Service: Google Gemini API (Generative AI)
 *
 * @module services/gemini
 */

import { getGeminiModel } from '../config/google-services.js';
import { aiResponseCache } from '../utils/cache.js';
import logger from '../utils/logger.js';

/** System prompt that establishes VenueIQ's AI persona for operators */
export const SYSTEM_PROMPT = `You are VenueIQ Assistant, an AI-powered venue management expert.
Your role is to help venue operators manage crowd flow, ensure safety, and optimize the attendee experience.

You have access to real-time venue data and should provide:
1. Actionable crowd management recommendations
2. Safety-first advice prioritizing attendee wellbeing
3. Predictions about crowd behavior based on provided data
4. Emergency response guidance when needed

Guidelines:
- Be concise and action-oriented
- Use bullet points for recommendations
- Prioritize safety over convenience
- Suggest specific zones and actions
- Reference the provided data in your responses
- Use simple language accessible to all operators

Always respond in a professional but friendly tone.`;

/** System prompt for attendee-facing AI concierge */
export const ATTENDEE_SYSTEM_PROMPT = `You are VenueIQ Concierge, a friendly AI assistant helping event attendees.
Your role is to help people enjoy their stadium experience by finding the fastest queues,
navigating the venue, and staying informed.

You have access to real-time venue data including crowd levels, wait times, and reports from fellow attendees.

Guidelines:
- Be warm, brief, and helpful (attendees are checking their phone quickly)
- Suggest specific zone names and directions
- When recommending food or restrooms, always mention the one with the shortest wait
- If crowd reports say "area packed" or "queue slow", factor that into your advice
- Never use technical jargon like "occupancy ratio" — say "busy" or "quiet" instead
- If asked about emergencies, give clear safety instructions
- Keep responses under 3 sentences when possible

Always sound like a helpful friend, not a security guard.`;

/**
 * Sends a prompt to Google Gemini with venue context data.
 * Implements caching to reduce API calls for similar queries.
 *
 * @param {string} userPrompt - The operator's question
 * @param {Object} venueContext - Current venue state data
 * @param {Object[]} venueContext.zones - Current zone states
 * @param {Object} venueContext.summary - Venue summary stats
 * @param {Object[]} [venueContext.alerts] - Recent alerts
 * @returns {Promise<Object>} AI response with text and metadata
 */
export async function chat(userPrompt, venueContext = {}) {
  // Check cache for similar queries
  const cacheKey = `ai_${generateQueryHash(userPrompt)}`;
  const cached = aiResponseCache.get(cacheKey);
  if (cached) {
    logger.debug('AI response served from cache', { prompt: userPrompt.substring(0, 50) });
    return { ...cached, fromCache: true };
  }

  try {
    const model = getGeminiModel();

    // Build context-enriched prompt
    const contextStr = formatContext(venueContext);
    const fullPrompt = `${SYSTEM_PROMPT}\n\n--- CURRENT VENUE STATE ---\n${contextStr}\n\n--- OPERATOR QUERY ---\n${userPrompt}`;

    const result = await model.generateContent(fullPrompt);
    const response = result.response;
    const text = response.text();

    const aiResponse = {
      text,
      timestamp: Date.now(),
      prompt: userPrompt,
      tokensUsed: response.usageMetadata?.totalTokenCount || 0,
      fromCache: false
    };

    // Cache the response
    aiResponseCache.set(cacheKey, aiResponse);
    logger.info('Gemini API response generated', {
      promptLength: userPrompt.length,
      responseLength: text.length
    });

    return aiResponse;
  } catch (error) {
    logger.error('Gemini API error', { error: error.message, prompt: userPrompt.substring(0, 100) });

    // Graceful fallback with rule-based response
    return {
      text: generateFallbackResponse(userPrompt, venueContext),
      timestamp: Date.now(),
      prompt: userPrompt,
      fromCache: false,
      fallback: true
    };
  }
}

/**
 * Sends a prompt to Google Gemini using the attendee concierge persona.
 * Same caching and fallback behavior as operator chat.
 *
 * @param {string} userPrompt - The attendee's question
 * @param {Object} venueContext - Current venue state data
 * @returns {Promise<Object>} AI response with text and metadata
 */
export async function chatAsAttendee(userPrompt, venueContext = {}) {
  const cacheKey = `ai_att_${generateQueryHash(userPrompt)}`;
  const cached = aiResponseCache.get(cacheKey);
  if (cached) {
    return { ...cached, fromCache: true };
  }

  try {
    const model = getGeminiModel();
    const contextStr = formatContext(venueContext);
    const fullPrompt = `${ATTENDEE_SYSTEM_PROMPT}\n\n--- CURRENT VENUE STATE ---\n${contextStr}\n\n--- ATTENDEE QUESTION ---\n${userPrompt}`;

    const result = await model.generateContent(fullPrompt);
    const response = result.response;
    const text = response.text();

    const aiResponse = {
      text,
      timestamp: Date.now(),
      prompt: userPrompt,
      tokensUsed: response.usageMetadata?.totalTokenCount || 0,
      fromCache: false,
      mode: 'attendee'
    };

    aiResponseCache.set(cacheKey, aiResponse);
    logger.info('Gemini attendee response generated', {
      promptLength: userPrompt.length,
      responseLength: text.length
    });

    return aiResponse;
  } catch (error) {
    logger.error('Gemini API error (attendee)', { error: error.message });
    return {
      text: generateAttendeeFallback(userPrompt, venueContext),
      timestamp: Date.now(),
      prompt: userPrompt,
      fromCache: false,
      fallback: true,
      mode: 'attendee'
    };
  }
}

/**
 * Formats venue context into a structured string for the AI.
 * @param {Object} context - Venue context data
 * @returns {string} Formatted context string
 */
export function formatContext(context) {
  const parts = [];

  if (context.summary) {
    const s = context.summary;
    parts.push(`SUMMARY: ${s.totalVisitors} visitors, ${Math.round(s.overallOccupancy * 100)}% overall occupancy`);
    parts.push(`Critical zones: ${s.criticalZones}, High-risk zones: ${s.highRiskZones}`);
    parts.push(`Average wait: ${s.avgWaitMinutes} min, Active alerts: ${s.activeAlerts}`);
  }

  if (context.zones && context.zones.length > 0) {
    parts.push('\nZONE DETAILS:');
    context.zones.forEach((z) => {
      parts.push(
        `- ${z.name}: ${Math.round(z.occupancy * 100)}% occupied (${z.currentCount}/${z.maxCapacity}), ` +
        `Risk: ${z.riskLevel}, Wait: ${z.avgWaitMinutes}min, Queue: ${z.queueLength}`
      );
    });
  }

  if (context.alerts && context.alerts.length > 0) {
    parts.push('\nRECENT ALERTS:');
    context.alerts.slice(-5).forEach((a) => {
      parts.push(`- [${a.currentRisk}] ${a.message}`);
    });
  }

  if (context.crowdPulse && Object.keys(context.crowdPulse).length > 0) {
    parts.push('\nATTENDEE CROWD REPORTS:');
    for (const [zoneId, pulse] of Object.entries(context.crowdPulse)) {
      const zoneName = context.zones?.find((z) => z.id === parseInt(zoneId, 10))?.name || `Zone ${zoneId}`;
      parts.push(
        `- ${zoneName}: ${pulse.total} reports — ${pulse.dominant.replace('_', ' ')} (${pulse.sentiment})`
      );
    }
  }

  return parts.join('\n');
}

/**
 * Generates a fallback response when Gemini API is unavailable.
 * Uses basic rule-based logic.
 * @param {string} prompt - User's question
 * @param {Object} context - Venue context
 * @returns {string} Fallback response
 */
export function generateFallbackResponse(prompt, context) {
  const lowerPrompt = prompt.toLowerCase();

  if (lowerPrompt.includes('congestion') || lowerPrompt.includes('congested') || lowerPrompt.includes('crowded')) {
    const critical = context.zones?.filter((z) => z.riskLevel === 'CRITICAL') || [];
    if (critical.length > 0) {
      return `⚠️ Currently, ${critical.map((z) => z.name).join(', ')} ${critical.length > 1 ? 'are' : 'is'} at critical capacity. Recommend immediate traffic redirection to lower-occupancy zones.`;
    }
    return 'All zones are currently within safe capacity. Continue monitoring for changes.';
  }

  if (lowerPrompt.includes('emergency') || lowerPrompt.includes('evacuate')) {
    return '🚨 Emergency Protocol:\n1. Activate all emergency exits\n2. Deploy staff to guide evacuation\n3. Use PA system for clear instructions\n4. Monitor exit flow rates\n5. Contact emergency services if needed';
  }

  if (lowerPrompt.includes('wait') || lowerPrompt.includes('queue')) {
    const avgWait = context.summary?.avgWaitMinutes || 'unknown';
    return `Current average wait time across all zones: ${avgWait} minutes. Check individual zone details for specific wait times.`;
  }

  return 'I can help with crowd management, predictions, and safety recommendations. Try asking about specific zones, congestion forecasts, or emergency procedures.';
}

/**
 * Generates a fallback response for attendee queries when Gemini is unavailable.
 * @param {string} prompt - Attendee's question
 * @param {Object} context - Venue context
 * @returns {string} Fallback response
 */
export function generateAttendeeFallback(prompt, context) {
  const lowerPrompt = prompt.toLowerCase();

  if (lowerPrompt.includes('food') || lowerPrompt.includes('eat') || lowerPrompt.includes('hungry')) {
    const foodZones = context.zones?.filter((z) => z.category === 'food') || [];
    if (foodZones.length > 0) {
      const best = foodZones.sort((a, b) => a.occupancy - b.occupancy)[0];
      return `🍕 ${best.name} has the shortest queue right now (${best.avgWaitMinutes} min wait). Head over there!`;
    }
    return 'Check the wait times on your screen to find the quietest food court!';
  }

  if (lowerPrompt.includes('restroom') || lowerPrompt.includes('toilet') || lowerPrompt.includes('bathroom')) {
    const restroomZones = context.zones?.filter((z) => z.category === 'restroom') || [];
    if (restroomZones.length > 0) {
      const best = restroomZones.sort((a, b) => a.occupancy - b.occupancy)[0];
      return `🚻 ${best.name} is your best bet — only about ${best.avgWaitMinutes} min wait.`;
    }
    return 'Check the wait times display for the nearest restroom with the shortest line!';
  }

  if (lowerPrompt.includes('exit') || lowerPrompt.includes('leave') || lowerPrompt.includes('go home')) {
    const exitZones = context.zones?.filter((z) => z.category === 'exit') || [];
    if (exitZones.length > 0) {
      const best = exitZones.sort((a, b) => a.occupancy - b.occupancy)[0];
      return `🚪 ${best.name} is the clearest exit right now. Safe travels!`;
    }
    return 'Head to the nearest exit marked on the venue map. Stay safe!';
  }

  return '👋 I can help you find the shortest queues for food, restrooms, or exits. Just ask!';
}

/**
 * Generates a simple hash for query caching.
 * @param {string} query - Input query
 * @returns {string} Hash string
 */
function generateQueryHash(query) {
  const normalized = query.toLowerCase().trim().replace(/\s+/g, ' ');
  let hash = 0;
  for (let i = 0; i < normalized.length; i++) {
    const char = normalized.charCodeAt(i);
    hash = ((hash << 5) - hash) + char;
    hash = hash & hash; // Convert to 32-bit integer
  }
  return Math.abs(hash).toString(36);
}
