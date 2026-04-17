/**
 * VenueIQ — Crowd Engine Unit Tests
 * ====================================
 * Tests for the core crowd simulation and analysis engine.
 */

import {
  initializeZones,
  simulateTick,
  getZones,
  getZoneById,
  getAlertHistory,
  applyAction,
  riskSeverity,
  generateAlertMessage
} from '../../src/services/crowd-engine.service.js';

describe('Crowd Engine Service', () => {
  beforeEach(() => {
    initializeZones();
  });

  describe('initializeZones()', () => {
    test('should initialize the correct number of zones', () => {
      const zones = getZones();
      expect(zones).toHaveLength(8);
    });

    test('each zone should have required properties', () => {
      const zones = getZones();
      zones.forEach((zone) => {
        expect(zone).toHaveProperty('id');
        expect(zone).toHaveProperty('name');
        expect(zone).toHaveProperty('currentCount');
        expect(zone).toHaveProperty('maxCapacity');
        expect(zone).toHaveProperty('occupancy');
        expect(zone).toHaveProperty('riskLevel');
        expect(zone).toHaveProperty('inflow');
        expect(zone).toHaveProperty('outflow');
        expect(zone).toHaveProperty('netFlow');
        expect(zone).toHaveProperty('queueLength');
        expect(zone).toHaveProperty('avgWaitMinutes');
        expect(zone).toHaveProperty('inflowHistory');
        expect(zone).toHaveProperty('coordinates');
      });
    });

    test('occupancy should be between 0 and 1', () => {
      const zones = getZones();
      zones.forEach((zone) => {
        expect(zone.occupancy).toBeGreaterThanOrEqual(0);
        expect(zone.occupancy).toBeLessThanOrEqual(1);
      });
    });

    test('current count should not exceed max capacity', () => {
      const zones = getZones();
      zones.forEach((zone) => {
        expect(zone.currentCount).toBeLessThanOrEqual(zone.maxCapacity);
        expect(zone.currentCount).toBeGreaterThanOrEqual(0);
      });
    });

    test('risk level should be a valid classification', () => {
      const validLevels = ['SAFE', 'MODERATE', 'HIGH', 'CRITICAL'];
      const zones = getZones();
      zones.forEach((zone) => {
        expect(validLevels).toContain(zone.riskLevel);
      });
    });
  });

  describe('simulateTick()', () => {
    test('should return zones, alerts, and summary', () => {
      const result = simulateTick();
      expect(result).toHaveProperty('zones');
      expect(result).toHaveProperty('alerts');
      expect(result).toHaveProperty('summary');
      expect(result.zones).toHaveLength(8);
    });

    test('summary should have correct structure', () => {
      const result = simulateTick();
      const { summary } = result;
      expect(summary).toHaveProperty('totalVisitors');
      expect(summary).toHaveProperty('totalCapacity');
      expect(summary).toHaveProperty('overallOccupancy');
      expect(summary).toHaveProperty('criticalZones');
      expect(summary).toHaveProperty('highRiskZones');
      expect(summary).toHaveProperty('avgWaitMinutes');
      expect(summary).toHaveProperty('activeAlerts');
    });

    test('total visitors should be non-negative', () => {
      const result = simulateTick();
      expect(result.summary.totalVisitors).toBeGreaterThanOrEqual(0);
    });
  });

  describe('getZoneById()', () => {
    test('should return zone with valid ID', () => {
      const zone = getZoneById(1);
      expect(zone).not.toBeNull();
      expect(zone.id).toBe(1);
    });

    test('should return null for invalid ID', () => {
      const zone = getZoneById(999);
      expect(zone).toBeNull();
    });
  });

  describe('applyAction()', () => {
    test('redirect should reduce current count', () => {
      // Run a few ticks to build up count
      simulateTick();
      simulateTick();
      const before = getZoneById(1);
      const beforeCount = before.currentCount;
      const result = applyAction(1, 'redirect');
      expect(result).not.toBeNull();
      expect(result.currentCount).toBeLessThan(beforeCount);
    });

    test('restrict should reduce inflow significantly', () => {
      simulateTick();
      const before = getZoneById(1);
      const beforeInflow = before.inflow;
      const result = applyAction(1, 'restrict');
      expect(result).not.toBeNull();
      // Restrict should cut inflow to at most 30% of original
      expect(result.inflow).toBeLessThanOrEqual(Math.ceil(beforeInflow * 0.3));
    });

    test('deploy_staff should increase outflow', () => {
      simulateTick();
      const before = getZoneById(1);
      const beforeOutflow = before.outflow;
      const result = applyAction(1, 'deploy_staff');
      expect(result).not.toBeNull();
      expect(result.outflow).toBeGreaterThan(beforeOutflow);
    });

    test('invalid action should return null', () => {
      const result = applyAction(1, 'invalid_action');
      expect(result).toBeNull();
    });

    test('invalid zone should return null', () => {
      const result = applyAction(999, 'redirect');
      expect(result).toBeNull();
    });
  });

  describe('riskSeverity()', () => {
    test('should return correct severity values', () => {
      expect(riskSeverity('SAFE')).toBe(0);
      expect(riskSeverity('MODERATE')).toBe(1);
      expect(riskSeverity('HIGH')).toBe(2);
      expect(riskSeverity('CRITICAL')).toBe(3);
    });

    test('unknown level should return 0', () => {
      expect(riskSeverity('UNKNOWN')).toBe(0);
    });
  });

  describe('generateAlertMessage()', () => {
    test('critical zone should generate critical message', () => {
      const zone = { name: 'Test Zone', riskLevel: 'CRITICAL', occupancy: 0.95, currentCount: 475, maxCapacity: 500 };
      const msg = generateAlertMessage(zone);
      expect(msg).toContain('CRITICAL');
      expect(msg).toContain('Test Zone');
    });

    test('high-risk zone should generate warning message', () => {
      const zone = { name: 'Test Zone', riskLevel: 'HIGH', occupancy: 0.8, currentCount: 400, maxCapacity: 500 };
      const msg = generateAlertMessage(zone);
      expect(msg).toContain('WARNING');
    });
  });

  describe('getAlertHistory()', () => {
    test('should return array', () => {
      const alerts = getAlertHistory();
      expect(Array.isArray(alerts)).toBe(true);
    });

    test('should respect limit parameter', () => {
      for (let i = 0; i < 50; i++) {
        simulateTick();
      }
      const alerts = getAlertHistory(5);
      expect(alerts.length).toBeLessThanOrEqual(5);
    });
  });
});
