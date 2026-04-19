/**
 * VenueIQ — Constants Unit Tests
 * =================================
 * Verifies constant definitions are frozen, consistent, and complete.
 */

import {
  RiskLevel,
  RISK_SEVERITY,
  CrowdCondition,
  VALID_CONDITIONS,
  CrowdSentiment,
  TrendDirection,
  ZoneCategory,
  VALID_ZONE_CATEGORIES,
  UserRole,
  VALID_ROLES,
  CrowdAction,
  VALID_ACTIONS,
  WSMessageType,
  Timing,
  Limits,
  HttpStatus
} from '../../src/utils/constants.js';

describe('Application Constants', () => {
  describe('RiskLevel', () => {
    test('should define all four risk levels', () => {
      expect(RiskLevel.SAFE).toBe('SAFE');
      expect(RiskLevel.MODERATE).toBe('MODERATE');
      expect(RiskLevel.HIGH).toBe('HIGH');
      expect(RiskLevel.CRITICAL).toBe('CRITICAL');
    });

    test('should be frozen (immutable)', () => {
      expect(() => { RiskLevel.NEW = 'test'; }).toThrow();
    });
  });

  describe('RISK_SEVERITY', () => {
    test('should assign increasing severity values', () => {
      expect(RISK_SEVERITY[RiskLevel.SAFE]).toBeLessThan(RISK_SEVERITY[RiskLevel.MODERATE]);
      expect(RISK_SEVERITY[RiskLevel.MODERATE]).toBeLessThan(RISK_SEVERITY[RiskLevel.HIGH]);
      expect(RISK_SEVERITY[RiskLevel.HIGH]).toBeLessThan(RISK_SEVERITY[RiskLevel.CRITICAL]);
    });

    test('severity values should be 0, 1, 2, 3', () => {
      expect(RISK_SEVERITY[RiskLevel.SAFE]).toBe(0);
      expect(RISK_SEVERITY[RiskLevel.CRITICAL]).toBe(3);
    });
  });

  describe('CrowdCondition', () => {
    test('should define three conditions', () => {
      expect(CrowdCondition.QUEUE_SLOW).toBe('queue_slow');
      expect(CrowdCondition.AREA_PACKED).toBe('area_packed');
      expect(CrowdCondition.ALL_CLEAR).toBe('all_clear');
    });

    test('VALID_CONDITIONS should match CrowdCondition values', () => {
      expect(VALID_CONDITIONS).toContain(CrowdCondition.QUEUE_SLOW);
      expect(VALID_CONDITIONS).toContain(CrowdCondition.AREA_PACKED);
      expect(VALID_CONDITIONS).toContain(CrowdCondition.ALL_CLEAR);
      expect(VALID_CONDITIONS).toHaveLength(3);
    });
  });

  describe('TrendDirection', () => {
    test('should define three directions', () => {
      expect(TrendDirection.RISING).toBe('RISING');
      expect(TrendDirection.STABLE).toBe('STABLE');
      expect(TrendDirection.FALLING).toBe('FALLING');
    });
  });

  describe('ZoneCategory', () => {
    test('should define all venue zone categories', () => {
      expect(ZoneCategory.ENTRANCE).toBe('entrance');
      expect(ZoneCategory.EXIT).toBe('exit');
      expect(ZoneCategory.FOOD).toBe('food');
      expect(ZoneCategory.RESTROOM).toBe('restroom');
      expect(ZoneCategory.SEATING).toBe('seating');
      expect(ZoneCategory.VIP).toBe('vip');
    });

    test('VALID_ZONE_CATEGORIES should match ZoneCategory values', () => {
      expect(VALID_ZONE_CATEGORIES).toHaveLength(
        Object.keys(ZoneCategory).length
      );
    });
  });

  describe('UserRole', () => {
    test('should define three roles', () => {
      expect(UserRole.ADMIN).toBe('admin');
      expect(UserRole.OPERATOR).toBe('operator');
      expect(UserRole.VIEWER).toBe('viewer');
    });

    test('VALID_ROLES should contain all role values', () => {
      expect(VALID_ROLES).toContain('admin');
      expect(VALID_ROLES).toContain('operator');
      expect(VALID_ROLES).toContain('viewer');
    });
  });

  describe('CrowdAction', () => {
    test('should define three crowd management actions', () => {
      expect(CrowdAction.REDIRECT).toBe('redirect');
      expect(CrowdAction.RESTRICT).toBe('restrict');
      expect(CrowdAction.DEPLOY_STAFF).toBe('deploy_staff');
    });

    test('VALID_ACTIONS should contain all action values', () => {
      expect(VALID_ACTIONS).toContain('redirect');
      expect(VALID_ACTIONS).toContain('restrict');
      expect(VALID_ACTIONS).toContain('deploy_staff');
    });
  });

  describe('WSMessageType', () => {
    test('should define all WebSocket message types', () => {
      expect(WSMessageType.INITIAL_STATE).toBe('INITIAL_STATE');
      expect(WSMessageType.CROWD_UPDATE).toBe('CROWD_UPDATE');
      expect(WSMessageType.EMERGENCY_ALERT).toBe('EMERGENCY_ALERT');
    });
  });

  describe('Timing', () => {
    test('all timing values should be positive numbers', () => {
      Object.values(Timing).forEach((val) => {
        expect(typeof val).toBe('number');
        expect(val).toBeGreaterThan(0);
      });
    });

    test('stale session timeout should be 30 minutes', () => {
      expect(Timing.STALE_SESSION_MS).toBe(30 * 60 * 1000);
    });
  });

  describe('Limits', () => {
    test('all limit values should be positive integers', () => {
      Object.values(Limits).forEach((val) => {
        expect(Number.isInteger(val)).toBe(true);
        expect(val).toBeGreaterThan(0);
      });
    });
  });

  describe('HttpStatus', () => {
    test('should define standard HTTP status codes', () => {
      expect(HttpStatus.OK).toBe(200);
      expect(HttpStatus.BAD_REQUEST).toBe(400);
      expect(HttpStatus.UNAUTHORIZED).toBe(401);
      expect(HttpStatus.NOT_FOUND).toBe(404);
      expect(HttpStatus.INTERNAL_ERROR).toBe(500);
    });
  });

  describe('Immutability', () => {
    test('all constants should be frozen', () => {
      const constants = [
        RiskLevel, RISK_SEVERITY, CrowdCondition, CrowdSentiment,
        TrendDirection, ZoneCategory, UserRole, CrowdAction,
        WSMessageType, Timing, Limits, HttpStatus
      ];

      constants.forEach((constant) => {
        expect(Object.isFrozen(constant)).toBe(true);
      });
    });
  });
});
