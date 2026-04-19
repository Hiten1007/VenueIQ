/**
 * VenueIQ — Google Maps Controller
 * ====================================
 * Initializes Google Maps with a custom venue overlay,
 * heatmap layer, and zone markers.
 *
 * Google Service: Google Maps Platform (Maps JS API + Heatmap)
 *
 * @file map-controller.js
 */

/* global google, document, fetch */

const MapController = (() => {
  'use strict';

  /** @type {google.maps.Map|null} */
  let map = null;

  /** @type {google.maps.visualization.HeatmapLayer|null} */
  let heatmapLayer = null;

  /** @type {google.maps.Circle[]} */
  const zoneCircles = [];

  /** @type {google.maps.InfoWindow|null} */
  let activeInfoWindow = null;

  /** @type {Object|null} Map configuration from server */
  let mapConfig = null;

  /**
   * Initializes the Google Maps instance.
   * Fetches config from the backend, loads the Maps API, and renders.
   */
  async function init() {
    try {
      // Fetch map configuration from backend (secure key delivery)
      const response = await fetch('/api/venue/map-config');
      mapConfig = await response.json();

      if (!mapConfig.apiKey) {
        renderFallbackMap();
        console.warn('Google Maps API key not configured. Using fallback map.');
        return;
      }

      // Load Google Maps API dynamically
      await loadMapsAPI(mapConfig.apiKey);

      // Create map
      createMap();

      console.log('🗺️ Google Maps initialized');
    } catch (error) {
      console.error('Maps initialization error:', error);
      renderFallbackMap();
    }
  }

  /**
   * Dynamically loads the Google Maps JavaScript API.
   * @param {string} apiKey - Google Maps API key
   * @returns {Promise<void>}
   */
  function loadMapsAPI(apiKey) {
    return new Promise((resolve, reject) => {
      if (window.google && window.google.maps) {
        resolve();
        return;
      }

      const script = document.createElement('script');
      script.src = `https://maps.googleapis.com/maps/api/js?key=${apiKey}&libraries=visualization&callback=__gmapsLoaded`;
      script.async = true;
      script.defer = true;
      script.onerror = reject;

      window.__gmapsLoaded = () => {
        delete window.__gmapsLoaded;
        resolve();
      };

      document.head.appendChild(script);
    });
  }

  /**
   * Creates the Google Maps instance with custom styling and zones.
   */
  function createMap() {
    const container = document.getElementById('venue-map');
    if (!container) return;

    container.innerHTML = '';

    map = new google.maps.Map(container, {
      center: mapConfig.center,
      zoom: mapConfig.zoom,
      styles: mapConfig.styles,
      disableDefaultUI: true,
      zoomControl: true,
      mapTypeControl: false,
      streetViewControl: false,
      fullscreenControl: true
    });

    // Create zone circles
    mapConfig.zones.forEach((zone) => {
      const circle = new google.maps.Circle({
        map,
        center: zone.center,
        radius: zone.radius,
        fillColor: '#4f6ef7',
        fillOpacity: 0.2,
        strokeColor: '#4f6ef7',
        strokeWeight: 1,
        strokeOpacity: 0.5,
        clickable: true
      });

      circle.addListener('click', () => {
        showZoneInfo(zone, circle);
      });

      circle.zoneId = zone.id;
      zoneCircles.push(circle);
    });

    // Initialize heatmap layer (empty initially)
    heatmapLayer = new google.maps.visualization.HeatmapLayer({
      map,
      radius: 30,
      opacity: 0.7,
      gradient: [
        'rgba(0, 212, 170, 0)',
        'rgba(0, 212, 170, 0.4)',
        'rgba(255, 159, 67, 0.6)',
        'rgba(255, 107, 107, 0.8)',
        'rgba(255, 71, 87, 1)'
      ]
    });
  }

  /**
   * Updates the heatmap and zone circles with new crowd data.
   * @param {Object[]} zones - Current zone states
   */
  function updateMap(zones) {
    if (!map || !heatmapLayer) return;

    // Update zone circle colours based on risk
    zones.forEach((zone) => {
      const circle = zoneCircles.find((c) => c.zoneId === zone.id);
      if (circle) {
        const color = getRiskColor(zone.riskLevel);
        circle.setOptions({
          fillColor: color,
          strokeColor: color,
          fillOpacity: 0.15 + zone.occupancy * 0.4
        });
      }
    });

    // Update heatmap data
    fetchHeatmapData();
  }

  /**
   * Fetches heatmap data from the server and updates the layer.
   */
  async function fetchHeatmapData() {
    try {
      const response = await fetch('/api/crowd/heatmap');
      const data = await response.json();

      if (data.points && heatmapLayer) {
        const heatmapData = data.points.map(
          (p) => new google.maps.LatLng(p.lat, p.lng)
        );
        heatmapLayer.setData(heatmapData);
      }
    } catch (error) {
      console.error('Heatmap data fetch error:', error);
    }
  }

  /**
   * Shows an info window with zone details.
   * @param {Object} zone - Zone configuration
   * @param {google.maps.Circle} circle - The circle overlay
   */
  function showZoneInfo(zone, _circle) {
    if (activeInfoWindow) activeInfoWindow.close();

    activeInfoWindow = new google.maps.InfoWindow({
      content: `
        <div style="padding:8px;font-family:Inter,sans-serif;color:#1a1a2e;">
          <h4 style="margin:0 0 8px;font-size:14px;">${zone.name}</h4>
          <p style="margin:0;font-size:12px;color:#666;">Zone ID: ${zone.id}</p>
          <p style="margin:4px 0 0;font-size:12px;color:#666;">Click zone cards below for details</p>
        </div>
      `,
      position: zone.center
    });

    activeInfoWindow.open(map);
  }

  /**
   * Returns a color based on risk level.
   * @param {string} riskLevel - SAFE | MODERATE | HIGH | CRITICAL
   * @returns {string} Hex color
   */
  function getRiskColor(riskLevel) {
    const colors = {
      SAFE: '#00d4aa',
      MODERATE: '#ff9f43',
      HIGH: '#ff6b6b',
      CRITICAL: '#ff4757'
    };
    return colors[riskLevel] || '#4f6ef7';
  }

  /**
   * Renders a CSS-based fallback map when Google Maps is unavailable.
   */
  function renderFallbackMap() {
    const container = document.getElementById('venue-map');
    if (!container) return;

    container.innerHTML = `
      <div style="display:flex;flex-direction:column;align-items:center;justify-content:center;
                  height:100%;background:var(--bg-tertiary);border-radius:var(--radius-md);padding:var(--space-xl);">
        <div style="font-size:3rem;margin-bottom:var(--space-md);">🏟️</div>
        <h3 style="color:var(--text-primary);font-size:var(--font-size-lg);margin-bottom:var(--space-sm);">
          Venue Map
        </h3>
        <p style="color:var(--text-secondary);font-size:var(--font-size-sm);text-align:center;max-width:300px;">
          Set <code>GOOGLE_MAPS_API_KEY</code> in your <code>.env</code> file to enable the interactive Google Maps view with live heatmap.
        </p>
        <div id="fallback-zones" style="display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin-top:var(--space-lg);width:100%;max-width:400px;">
        </div>
      </div>
    `;
  }

  /**
   * Updates the fallback map with zone indicators.
   * @param {Object[]} zones - Current zone states
   */
  function updateFallbackMap(zones) {
    const container = document.getElementById('fallback-zones');
    if (!container) return;

    container.innerHTML = zones.map((zone) => {
      const color = getRiskColor(zone.riskLevel);
      const pct = Math.round(zone.occupancy * 100);
      return `
        <div style="background:${color}20;border:1px solid ${color};border-radius:8px;
                    padding:8px;text-align:center;font-size:11px;color:var(--text-primary);">
          <div style="font-weight:700;">${zone.name.split(' ')[0]}</div>
          <div style="font-size:16px;font-weight:800;color:${color};">${pct}%</div>
        </div>
      `;
    }).join('');
  }

  return { init, updateMap, updateFallbackMap };
})();
