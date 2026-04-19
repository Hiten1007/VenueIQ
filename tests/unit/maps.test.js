/**
 * VenueIQ — Maps Service Unit Tests
 * =====================================
 * Tests for venue map configuration, heatmap data generation,
 * and zone filtering utilities.
 */

import {
  getVenueMapConfig,
  getZoneRadius,
  getMapStyles,
  generateHeatmapData,
  getZonesByCategory,
  getWayfindingData
} from '../../src/services/maps.service.js';

describe('Maps Service', () => {
  describe('getVenueMapConfig()', () => {
    test('should return a map configuration object', () => {
      const config = getVenueMapConfig();
      expect(config).toHaveProperty('center');
      expect(config.center).toHaveProperty('lat');
      expect(config.center).toHaveProperty('lng');
      expect(config).toHaveProperty('zoom');
      expect(config).toHaveProperty('zones');
      expect(config).toHaveProperty('styles');
    });

    test('center should be valid coordinates', () => {
      const config = getVenueMapConfig();
      expect(config.center.lat).toBeGreaterThan(0);
      expect(config.center.lng).toBeGreaterThan(0);
    });

    test('zones should have id, name, center, and radius', () => {
      const config = getVenueMapConfig();
      config.zones.forEach((zone) => {
        expect(zone).toHaveProperty('id');
        expect(zone).toHaveProperty('name');
        expect(zone).toHaveProperty('center');
        expect(zone).toHaveProperty('radius');
        expect(zone.radius).toBeGreaterThan(0);
      });
    });
  });

  describe('getZoneRadius()', () => {
    test('should scale radius with capacity', () => {
      const small = getZoneRadius(100);
      const large = getZoneRadius(600);
      expect(large).toBeGreaterThan(small);
    });

    test('should return a positive number', () => {
      expect(getZoneRadius(100)).toBeGreaterThan(0);
      expect(getZoneRadius(1)).toBeGreaterThan(0);
    });

    test('should return an integer', () => {
      expect(Number.isInteger(getZoneRadius(300))).toBe(true);
    });
  });

  describe('getMapStyles()', () => {
    test('should return an array of style objects', () => {
      const styles = getMapStyles();
      expect(Array.isArray(styles)).toBe(true);
      expect(styles.length).toBeGreaterThan(0);
    });

    test('each style should have elementType or featureType', () => {
      const styles = getMapStyles();
      styles.forEach((style) => {
        const hasType = style.elementType || style.featureType;
        expect(hasType).toBeTruthy();
      });
    });
  });

  describe('generateHeatmapData()', () => {
    test('should generate points from zone data', () => {
      const zones = [
        { id: 1, occupancy: 0.5, riskLevel: 'MODERATE' },
        { id: 2, occupancy: 0.9, riskLevel: 'HIGH' }
      ];

      const points = generateHeatmapData(zones);
      expect(points.length).toBeGreaterThan(0);
    });

    test('each point should have lat, lng, and weight', () => {
      const zones = [{ id: 1, occupancy: 0.5, riskLevel: 'SAFE' }];
      const points = generateHeatmapData(zones);

      points.forEach((p) => {
        expect(p).toHaveProperty('lat');
        expect(p).toHaveProperty('lng');
        expect(p).toHaveProperty('weight');
        expect(typeof p.lat).toBe('number');
        expect(typeof p.lng).toBe('number');
      });
    });

    test('higher occupancy should generate more points', () => {
      const lowOcc = generateHeatmapData([{ id: 1, occupancy: 0.1, riskLevel: 'SAFE' }]);
      const highOcc = generateHeatmapData([{ id: 1, occupancy: 0.9, riskLevel: 'CRITICAL' }]);
      expect(highOcc.length).toBeGreaterThanOrEqual(lowOcc.length);
    });

    test('should handle zones not in config gracefully', () => {
      const zones = [{ id: 999, occupancy: 0.5, riskLevel: 'SAFE' }];
      const points = generateHeatmapData(zones);
      expect(points).toHaveLength(0);
    });
  });

  describe('getZonesByCategory()', () => {
    test('should return food zones', () => {
      const food = getZonesByCategory('food');
      expect(food.length).toBeGreaterThan(0);
      food.forEach((z) => expect(z.category).toBe('food'));
    });

    test('should return restroom zones', () => {
      const restrooms = getZonesByCategory('restroom');
      expect(restrooms.length).toBeGreaterThan(0);
    });

    test('should return empty array for unknown category', () => {
      const result = getZonesByCategory('helicopter_pad');
      expect(result).toHaveLength(0);
    });

    test('each zone should have coordinates', () => {
      const zones = getZonesByCategory('entrance');
      zones.forEach((z) => {
        expect(z).toHaveProperty('center');
        expect(z.center).toHaveProperty('lat');
        expect(z.center).toHaveProperty('lng');
      });
    });
  });

  describe('getWayfindingData()', () => {
    test('should return from/to coordinates for valid zones', () => {
      const data = getWayfindingData(1, 3);
      expect(data).not.toBeNull();
      expect(data.from.id).toBe(1);
      expect(data.to.id).toBe(3);
      expect(data.from).toHaveProperty('lat');
      expect(data.to).toHaveProperty('lat');
    });

    test('should return null if source zone not found', () => {
      expect(getWayfindingData(999, 1)).toBeNull();
    });

    test('should return null if destination zone not found', () => {
      expect(getWayfindingData(1, 999)).toBeNull();
    });
  });
});
