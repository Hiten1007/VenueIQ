/**
 * VenueIQ — Gemini AI Service Unit Tests
 * =========================================
 * Tests for AI chat, fallback responses, and context formatting.
 */

import {
  formatContext,
  generateFallbackResponse,
  generateAttendeeFallback,
  SYSTEM_PROMPT,
  ATTENDEE_SYSTEM_PROMPT
} from '../../src/services/gemini.service.js';

describe('Gemini Service', () => {
  describe('System Prompts', () => {
    test('operator prompt should define the AI persona', () => {
      expect(SYSTEM_PROMPT).toContain('VenueIQ Assistant');
      expect(SYSTEM_PROMPT).toContain('crowd management');
      expect(SYSTEM_PROMPT).toContain('safety');
    });

    test('attendee prompt should be friendly and concise', () => {
      expect(ATTENDEE_SYSTEM_PROMPT).toContain('VenueIQ Concierge');
      expect(ATTENDEE_SYSTEM_PROMPT).toContain('friendly');
      expect(ATTENDEE_SYSTEM_PROMPT).toContain('shortest wait');
    });

    test('prompts should be non-empty strings', () => {
      expect(typeof SYSTEM_PROMPT).toBe('string');
      expect(SYSTEM_PROMPT.length).toBeGreaterThan(100);
      expect(typeof ATTENDEE_SYSTEM_PROMPT).toBe('string');
      expect(ATTENDEE_SYSTEM_PROMPT.length).toBeGreaterThan(100);
    });
  });

  describe('formatContext()', () => {
    test('should format summary data', () => {
      const context = {
        summary: {
          totalVisitors: 1500,
          overallOccupancy: 0.65,
          criticalZones: 1,
          highRiskZones: 2,
          avgWaitMinutes: 8,
          activeAlerts: 3
        }
      };

      const result = formatContext(context);
      expect(result).toContain('1500');
      expect(result).toContain('65%');
      expect(result).toContain('Critical zones: 1');
      expect(result).toContain('Average wait: 8');
    });

    test('should format zone details', () => {
      const context = {
        zones: [
          {
            name: 'Food Court A',
            occupancy: 0.75,
            currentCount: 225,
            maxCapacity: 300,
            riskLevel: 'HIGH',
            avgWaitMinutes: 12,
            queueLength: 15
          }
        ]
      };

      const result = formatContext(context);
      expect(result).toContain('Food Court A');
      expect(result).toContain('75%');
      expect(result).toContain('HIGH');
    });

    test('should format alert data', () => {
      const context = {
        alerts: [
          { currentRisk: 'CRITICAL', message: 'Zone at capacity' }
        ]
      };

      const result = formatContext(context);
      expect(result).toContain('CRITICAL');
      expect(result).toContain('Zone at capacity');
    });

    test('should handle empty context gracefully', () => {
      const result = formatContext({});
      expect(result).toBe('');
    });

    test('should format crowd pulse data', () => {
      const context = {
        zones: [
          { id: 3, name: 'Food Court A', occupancy: 0.8, currentCount: 240, maxCapacity: 300, riskLevel: 'HIGH', avgWaitMinutes: 10, queueLength: 15 }
        ],
        crowdPulse: {
          3: { total: 5, dominant: 'area_packed', sentiment: 'negative' }
        }
      };

      const result = formatContext(context);
      expect(result).toContain('ATTENDEE CROWD REPORTS');
      expect(result).toContain('Food Court A');
      expect(result).toContain('area packed');
    });
  });

  describe('generateFallbackResponse()', () => {
    const context = {
      zones: [
        { name: 'Main Entrance', riskLevel: 'CRITICAL', occupancy: 0.95 },
        { name: 'Food Court', riskLevel: 'SAFE', occupancy: 0.3 }
      ],
      summary: { avgWaitMinutes: 10 }
    };

    test('should respond to congestion queries', () => {
      const response = generateFallbackResponse('Is there any congestion?', context);
      expect(response).toContain('Main Entrance');
      expect(response).toContain('critical');
    });

    test('should respond to emergency queries', () => {
      const response = generateFallbackResponse('What if there is an emergency?', context);
      expect(response).toContain('Emergency Protocol');
      expect(response).toContain('evacuation');
    });

    test('should respond to wait time queries', () => {
      const response = generateFallbackResponse('How long is the wait?', context);
      expect(response).toContain('10');
    });

    test('should return a generic response for unknown queries', () => {
      const response = generateFallbackResponse('Tell me a joke', context);
      expect(response).toContain('crowd management');
    });

    test('should handle no critical zones', () => {
      const safeContext = {
        zones: [{ name: 'Z1', riskLevel: 'SAFE' }]
      };
      const response = generateFallbackResponse('Is it crowded?', safeContext);
      expect(response).toContain('safe capacity');
    });
  });

  describe('generateAttendeeFallback()', () => {
    const context = {
      zones: [
        { name: 'Food Court A', category: 'food', occupancy: 0.3, avgWaitMinutes: 3 },
        { name: 'Food Court B', category: 'food', occupancy: 0.8, avgWaitMinutes: 12 },
        { name: 'Restroom East', category: 'restroom', occupancy: 0.4, avgWaitMinutes: 4 },
        { name: 'Emergency Exit', category: 'exit', occupancy: 0.2, avgWaitMinutes: 1 }
      ]
    };

    test('should suggest the least busy food option', () => {
      const response = generateAttendeeFallback('Where can I get food?', context);
      expect(response).toContain('Food Court A');
      expect(response).toContain('3 min');
    });

    test('should suggest the least busy restroom', () => {
      const response = generateAttendeeFallback('Where is the toilet?', context);
      expect(response).toContain('Restroom East');
    });

    test('should suggest the clearest exit', () => {
      const response = generateAttendeeFallback('I want to leave', context);
      expect(response).toContain('Emergency Exit');
    });

    test('should return generic help for unknown queries', () => {
      const response = generateAttendeeFallback('something random', context);
      expect(response).toContain('shortest queues');
    });
  });
});
