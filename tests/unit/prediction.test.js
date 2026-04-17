import {
  exponentialMovingAverage,
  detectTrend,
  calculateConfidence,
  predictZoneDensity,
  predictAllZones,
  getEarlyWarnings,
  getBestTimeToVisit
} from '../../src/services/prediction.service.js';

describe('Prediction Service', () => {
  describe('exponentialMovingAverage()', () => {
    test('single value should return that value', () => {
      expect(exponentialMovingAverage([42])).toBe(42);
    });

    test('empty array should return 0', () => {
      expect(exponentialMovingAverage([])).toBe(0);
    });

    test('constant series should return constant', () => {
      const result = exponentialMovingAverage([10, 10, 10, 10]);
      expect(result).toBeCloseTo(10, 1);
    });

    test('increasing series should trend upward', () => {
      const result = exponentialMovingAverage([1, 2, 3, 4, 5]);
      expect(result).toBeGreaterThan(1);
      expect(result).toBeLessThan(5);
    });

    test('custom smoothing factor should work', () => {
      const low = exponentialMovingAverage([1, 10], 0.1);
      const high = exponentialMovingAverage([1, 10], 0.9);
      expect(high).toBeGreaterThan(low);
    });
  });

  describe('detectTrend()', () => {
    test('increasing data should return RISING', () => {
      const result = detectTrend([1, 3, 5, 7, 9, 12]);
      expect(result).toBe('RISING');
    });

    test('decreasing data should return FALLING', () => {
      const result = detectTrend([12, 9, 7, 5, 3, 1]);
      expect(result).toBe('FALLING');
    });

    test('flat data should return STABLE', () => {
      const result = detectTrend([5, 5, 5, 5, 5]);
      expect(result).toBe('STABLE');
    });

    test('insufficient data should return STABLE', () => {
      expect(detectTrend([1, 2])).toBe('STABLE');
      expect(detectTrend([])).toBe('STABLE');
      expect(detectTrend(null)).toBe('STABLE');
    });
  });

  describe('calculateConfidence()', () => {
    test('constant data should have high confidence', () => {
      const result = calculateConfidence([10, 10, 10, 10, 10]);
      expect(result).toBeGreaterThanOrEqual(0.9);
    });

    test('highly variable data should have lower confidence', () => {
      const result = calculateConfidence([1, 50, 2, 48, 3, 47]);
      expect(result).toBeLessThan(0.7);
    });

    test('should return 0.5 for insufficient data', () => {
      expect(calculateConfidence([5])).toBe(0.5);
      expect(calculateConfidence([])).toBe(0.5);
    });

    test('result should be between 0.3 and 0.95', () => {
      const result = calculateConfidence([1, 2, 100, 3, 200]);
      expect(result).toBeGreaterThanOrEqual(0.3);
      expect(result).toBeLessThanOrEqual(0.95);
    });
  });

  describe('predictZoneDensity()', () => {
    const mockZone = {
      id: 1,
      name: 'Test Zone',
      currentCount: 200,
      maxCapacity: 400,
      occupancy: 0.5,
      inflow: 20,
      outflow: 15,
      netFlow: 5,
      inflowHistory: [18, 19, 20, 21, 22, 20, 19, 21, 20, 22],
      riskLevel: 'SAFE'
    };

    test('should return prediction with required fields', () => {
      const result = predictZoneDensity(mockZone);
      expect(result).toHaveProperty('zoneId', 1);
      expect(result).toHaveProperty('zoneName', 'Test Zone');
      expect(result).toHaveProperty('currentOccupancy');
      expect(result).toHaveProperty('predictedOccupancy');
      expect(result).toHaveProperty('predictedCount');
      expect(result).toHaveProperty('predictedRisk');
      expect(result).toHaveProperty('trend');
      expect(result).toHaveProperty('confidence');
      expect(result).toHaveProperty('timestamp');
    });

    test('predicted count should not exceed max capacity', () => {
      const result = predictZoneDensity(mockZone, 60);
      expect(result.predictedCount).toBeLessThanOrEqual(mockZone.maxCapacity);
    });

    test('predicted count should not be negative', () => {
      const zoneWithHighOutflow = {
        ...mockZone,
        outflow: 50,
        inflowHistory: [5, 5, 5, 5, 5]
      };
      const result = predictZoneDensity(zoneWithHighOutflow, 60);
      expect(result.predictedCount).toBeGreaterThanOrEqual(0);
    });

    test('predicted risk should be valid', () => {
      const validRisks = ['SAFE', 'MODERATE', 'HIGH', 'CRITICAL'];
      const result = predictZoneDensity(mockZone);
      expect(validRisks).toContain(result.predictedRisk);
    });
  });

  describe('predictAllZones()', () => {
    test('should return predictions for all zones', () => {
      const zones = [
        { id: 1, name: 'Z1', currentCount: 100, maxCapacity: 200, occupancy: 0.5, inflow: 10, outflow: 8, inflowHistory: [10, 10, 10], riskLevel: 'SAFE' },
        { id: 2, name: 'Z2', currentCount: 180, maxCapacity: 200, occupancy: 0.9, inflow: 15, outflow: 5, inflowHistory: [12, 13, 14, 15], riskLevel: 'HIGH' }
      ];

      const results = predictAllZones(zones);
      expect(results).toHaveLength(2);
      expect(results[0].zoneId).toBe(1);
      expect(results[1].zoneId).toBe(2);
    });
  });

  describe('getEarlyWarnings()', () => {
    test('should flag zones predicted to be critical', () => {
      const zones = [
        { id: 1, name: 'Full Zone', currentCount: 390, maxCapacity: 400, occupancy: 0.975, inflow: 25, outflow: 5, inflowHistory: [20, 22, 24, 25, 26, 27, 28], riskLevel: 'CRITICAL' }
      ];

      const warnings = getEarlyWarnings(zones);
      expect(warnings.length).toBeGreaterThanOrEqual(1);
    });
  });

  describe('getBestTimeToVisit()', () => {
    test('should advise "Go now" for quiet zones', () => {
      const zone = {
        occupancy: 0.2,
        inflowHistory: [5, 5, 5, 5, 5, 5, 5, 5, 5, 5]
      };
      const result = getBestTimeToVisit(zone);
      expect(result.advice).toBe('Go now');
      expect(result.urgency).toBe('low');
    });

    test('should advise "Wait" for busy zones with rising trend', () => {
      const zone = {
        occupancy: 0.8,
        inflowHistory: [10, 15, 20, 25, 30, 35, 40, 45, 50, 55]
      };
      const result = getBestTimeToVisit(zone);
      expect(result.advice).toContain('Wait');
      expect(result.urgency).toBe('high');
    });

    test('should advise "Go now" for falling trend regardless of occupancy', () => {
      const zone = {
        occupancy: 0.6,
        inflowHistory: [50, 45, 40, 35, 30, 25, 20, 15, 10, 5]
      };
      const result = getBestTimeToVisit(zone);
      expect(result.advice).toBe('Go now');
      expect(result.reason).toContain('thinning');
    });

    test('should always return advice, reason, and urgency fields', () => {
      const zone = {
        occupancy: 0.5,
        inflowHistory: [10, 10, 10, 10, 10]
      };
      const result = getBestTimeToVisit(zone);
      expect(result).toHaveProperty('advice');
      expect(result).toHaveProperty('reason');
      expect(result).toHaveProperty('urgency');
      expect(['low', 'medium', 'high']).toContain(result.urgency);
    });
  });
});
