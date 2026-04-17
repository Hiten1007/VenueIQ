/**
 * VenueIQ — Google Maps Service
 * ================================
 * Server-side utilities for Google Maps Platform integration.
 * Provides venue layout data and coordinates for the frontend map.
 *
 * Google Service: Google Maps Platform (Maps JavaScript API)
 *
 * @module services/maps
 */

import config from '../config/index.js';
import { ZONE_CONFIG } from './crowd-engine.service.js';

/**
 * Returns the Google Maps API key for frontend embedding.
 * The key is never exposed in public HTML — only via API call.
 * @returns {string} Maps API key
 */
export function getMapsApiKey() {
  return config.google.mapsApiKey;
}

/**
 * Returns the venue map configuration for the frontend.
 * Includes center coordinates, zoom level, and zone polygons.
 * @returns {Object} Map configuration
 */
export function getVenueMapConfig() {
  return {
    center: { lat: 28.6134, lng: 77.2090 },
    zoom: 18,
    mapId: 'venueiq_stadium_map',
    styles: getMapStyles(),
    zones: ZONE_CONFIG.map((zone) => ({
      id: zone.id,
      name: zone.name,
      center: { lat: zone.lat, lng: zone.lng },
      radius: getZoneRadius(zone.maxCapacity)
    }))
  };
}

/**
 * Calculates the display radius for a zone based on capacity.
 * Larger zones get larger circles on the map.
 * @param {number} capacity - Zone max capacity
 * @returns {number} Radius in meters
 */
export function getZoneRadius(capacity) {
  const baseRadius = 15;
  const scale = Math.sqrt(capacity / 100);
  return Math.round(baseRadius * scale);
}

/**
 * Returns custom map styling for a dark-theme venue map.
 * Reduces visual clutter to focus attention on crowd data.
 * @returns {Object[]} Google Maps style array
 */
export function getMapStyles() {
  return [
    { elementType: 'geometry', stylers: [{ color: '#0a0e27' }] },
    { elementType: 'labels.text.stroke', stylers: [{ color: '#0a0e27' }] },
    { elementType: 'labels.text.fill', stylers: [{ color: '#8892b0' }] },
    {
      featureType: 'road',
      elementType: 'geometry',
      stylers: [{ color: '#1a1f3a' }]
    },
    {
      featureType: 'water',
      elementType: 'geometry',
      stylers: [{ color: '#0d1117' }]
    },
    {
      featureType: 'poi',
      stylers: [{ visibility: 'off' }]
    },
    {
      featureType: 'transit',
      stylers: [{ visibility: 'off' }]
    }
  ];
}

/**
 * Generates heatmap data from zone occupancy for Google Maps Heatmap Layer.
 * @param {Object[]} zones - Current zone states
 * @returns {Object[]} Heatmap data points with lat, lng, and weight
 */
export function generateHeatmapData(zones) {
  const points = [];

  zones.forEach((zone) => {
    const zoneConfig = ZONE_CONFIG.find((z) => z.id === zone.id);
    if (!zoneConfig) return;

    // Generate cluster of points based on occupancy
    const pointCount = Math.max(1, Math.round(zone.occupancy * 10));

    for (let i = 0; i < pointCount; i++) {
      // Spread points slightly around zone center for realistic heatmap
      const jitterLat = (Math.random() - 0.5) * 0.0003;
      const jitterLng = (Math.random() - 0.5) * 0.0003;

      points.push({
        lat: zoneConfig.lat + jitterLat,
        lng: zoneConfig.lng + jitterLng,
        weight: zone.occupancy
      });
    }
  });

  return points;
}

/**
 * Returns zones filtered by category (food, restroom, exit, etc.).
 * Used by the attendee portal to find best options.
 * @param {string} category - Zone category to filter
 * @returns {Object[]} Matching zone configs with coordinates
 */
export function getZonesByCategory(category) {
  return ZONE_CONFIG
    .filter((z) => z.category === category)
    .map((z) => ({
      id: z.id,
      name: z.name,
      category: z.category,
      center: { lat: z.lat, lng: z.lng },
      radius: getZoneRadius(z.maxCapacity)
    }));
}

/**
 * Returns coordinate data for wayfinding between two zones.
 * Used by the attendee portal to show navigation routes.
 * @param {number} fromZoneId - Starting zone ID
 * @param {number} toZoneId - Destination zone ID
 * @returns {Object|null} From/to coordinates or null if zone not found
 */
export function getWayfindingData(fromZoneId, toZoneId) {
  const from = ZONE_CONFIG.find((z) => z.id === fromZoneId);
  const to = ZONE_CONFIG.find((z) => z.id === toZoneId);
  if (!from || !to) return null;

  return {
    from: { id: from.id, name: from.name, lat: from.lat, lng: from.lng },
    to: { id: to.id, name: to.name, lat: to.lat, lng: to.lng }
  };
}
