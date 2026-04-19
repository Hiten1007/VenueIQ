/**
 * VenueIQ — Main Application Module
 * ====================================
 * Entry point for the frontend application.
 * Initializes all modules and manages WebSocket connection.
 *
 * @file app.js
 */

/* global document, window, WebSocket, fetch, Accessibility, CrowdViz, AIChat, MapController, Charts */

const App = (() => {
  'use strict';

  /** @type {WebSocket|null} */
  let ws = null;

  /** @type {number} Reconnection attempt counter */
  let reconnectAttempts = 0;

  /** @type {number} Max reconnection attempts */
  const MAX_RECONNECT = 10;

  /** @type {ReturnType<typeof setTimeout>|null} Reconnection timer handle */
  let reconnectTimer = null;

  /**
   * Initializes the entire application.
   * Called on DOMContentLoaded.
   */
  function init() {
    console.log('🏟️ VenueIQ initializing...');

    // Initialize all modules
    Accessibility.init();
    AIChat.init();
    Charts.init();

    // Fetch initial data then connect WebSocket
    fetchInitialData().then(() => {
      connectWebSocket();
      MapController.init();
    });

    // Language selector
    const langSelect = document.getElementById('language-select');
    if (langSelect) {
      langSelect.addEventListener('change', handleLanguageChange);
    }

    // Fetch predictions periodically
    setInterval(fetchPredictions, 15000);

    console.log('🏟️ VenueIQ ready');
  }

  /**
   * Fetches initial crowd data via REST API.
   */
  async function fetchInitialData() {
    try {
      const response = await fetch('/api/crowd/zones');
      const data = await response.json();

      CrowdViz.updateStats(data.summary);
      CrowdViz.renderZones(data.zones);
    } catch (error) {
      console.error('Failed to fetch initial data:', error);
      CrowdViz.showToast('Failed to connect to server', 'danger');
    }
  }

  /**
   * Establishes a WebSocket connection for real-time updates.
   * Implements automatic reconnection with exponential backoff.
   */
  function connectWebSocket() {
    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const wsUrl = `${protocol}//${window.location.host}/ws`;

    try {
      ws = new WebSocket(wsUrl);

      ws.onopen = () => {
        console.log('🔌 WebSocket connected');
        clearTimeout(reconnectTimer);
        reconnectTimer = null;
        reconnectAttempts = 0;
        updateConnectionStatus(true);
      };

      ws.onmessage = (event) => {
        try {
          const message = JSON.parse(event.data);
          handleWSMessage(message);
        } catch (e) {
          console.error('WebSocket message parse error:', e);
        }
      };

      ws.onclose = () => {
        console.log('🔌 WebSocket disconnected');
        updateConnectionStatus(false);
        scheduleReconnect();
      };

      ws.onerror = (error) => {
        console.error('WebSocket error:', error);
        updateConnectionStatus(false);
      };
    } catch (error) {
      console.error('WebSocket connection failed:', error);
      updateConnectionStatus(false);
      scheduleReconnect();
    }
  }

  /**
   * Handles incoming WebSocket messages.
   * @param {Object} message - Parsed message object
   */
  function handleWSMessage(message) {
    switch (message.type) {
      case 'INITIAL_STATE':
        CrowdViz.updateStats(message.data.summary);
        CrowdViz.renderZones(message.data.zones);
        break;

      case 'CROWD_UPDATE':
        CrowdViz.updateStats(message.data.summary);
        CrowdViz.renderZones(message.data.zones);
        Charts.updateChart(message.data.summary, message.data.zones);

        // Update map
        MapController.updateMap(message.data.zones);
        MapController.updateFallbackMap(message.data.zones);

        // Process alerts
        if (message.data.alerts && message.data.alerts.length > 0) {
          CrowdViz.renderAlerts(message.data.alerts);
          message.data.alerts.forEach((alert) => {
            const type = alert.currentRisk === 'CRITICAL' ? 'danger' : 'warning';
            CrowdViz.showToast(alert.message, type);
          });
        }
        break;

      case 'EMERGENCY_ALERT':
        if (message.data && message.data.message) {
          CrowdViz.showToast(`🚨 EMERGENCY: ${message.data.message}`, 'danger', 15000);
        }
        break;

      default:
        console.log('Unknown WS message type:', message.type);
    }
  }

  /**
   * Schedules WebSocket reconnection with exponential backoff.
   */
  function scheduleReconnect() {
    if (reconnectAttempts >= MAX_RECONNECT) {
      console.warn('Max reconnection attempts reached');
      CrowdViz.showToast('Connection lost. Please refresh the page.', 'danger', 10000);
      return;
    }

    // Exponential backoff: 1s, 2s, 4s, 8s, ...
    const delay = Math.min(1000 * Math.pow(2, reconnectAttempts), 30000);
    reconnectAttempts++;

    console.log(`Reconnecting in ${delay / 1000}s (attempt ${reconnectAttempts}/${MAX_RECONNECT})`);

    reconnectTimer = setTimeout(() => {
      connectWebSocket();
    }, delay);
  }

  /**
   * Updates the connection status indicator.
   * @param {boolean} connected - Whether connected
   */
  function updateConnectionStatus(connected) {
    const dot = document.getElementById('status-dot');
    const text = document.getElementById('status-text');
    const statusEl = document.getElementById('connection-status');

    if (dot) {
      dot.style.background = connected ? 'var(--risk-safe)' : 'var(--risk-critical)';
    }
    if (text) {
      text.textContent = connected ? 'Live' : 'Offline';
    }
    if (statusEl) {
      statusEl.setAttribute('aria-label', `Connection status: ${connected ? 'Connected' : 'Disconnected'}`);
    }
  }

  /**
   * Fetches predictions from the server.
   */
  async function fetchPredictions() {
    try {
      const response = await fetch('/api/crowd/predictions?minutes=15');
      const data = await response.json();
      CrowdViz.renderPredictions(data.predictions);
    } catch (error) {
      console.error('Predictions fetch error:', error);
    }
  }

  /**
   * Applies a crowd management action to a zone.
   * @param {number} zoneId - Zone ID
   * @param {string} action - Action type
   */
  async function applyAction(zoneId, action) {
    try {
      const response = await fetch('/api/crowd/action', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ zoneId, action })
      });

      const data = await response.json();

      if (response.ok) {
        CrowdViz.showToast(
          `Action "${action}" applied to ${data.zone.name}. New risk: ${data.zone.riskLevel}`,
          'success'
        );
        Accessibility.announce(`Action ${action} applied to ${data.zone.name}`);
      } else {
        CrowdViz.showToast(data.error || 'Action failed', 'danger');
      }
    } catch (_error) {
      CrowdViz.showToast('Failed to apply action', 'danger');
    }
  }

  /**
   * Handles language change via Google Cloud Translation API.
   * @param {Event} e - Change event
   */
  async function handleLanguageChange(e) {
    const lang = e.target.value;
    if (lang === 'en') {
      // Reset to English — reload page
      Accessibility.announce('Language set to English');
      return;
    }

    CrowdViz.showToast(`Translating to ${e.target.options[e.target.selectedIndex].text}...`, 'success', 2000);

    try {
      // Translate key UI texts
      const textsToTranslate = [
        'Total Visitors',
        'Avg Occupancy',
        'Avg Wait Time',
        'Active Alerts',
        'Live Venue Map',
        'AI Assistant',
        'Live Alerts',
        'Predictions',
        'Real-Time Analytics'
      ];

      const response = await fetch('/api/venue/translate-batch', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ texts: textsToTranslate, targetLang: lang })
      });

      const data = await response.json();

      if (data.translations) {
        // Update labels
        const labels = document.querySelectorAll('.stat-card__label');
        labels.forEach((label, i) => {
          if (data.translations[i]) {
            label.textContent = data.translations[i].text;
          }
        });

        // Update section titles
        const titles = document.querySelectorAll('.card__title');
        const titleMap = { 4: 5, 5: 6, 6: 7, 7: 8 };
        titles.forEach((title, idx) => {
          const transIdx = titleMap[idx];
          if (transIdx !== undefined && data.translations[transIdx]) {
            const emoji = title.textContent.match(/^[\s\S]?\s/)?.[0] || '';
            title.textContent = emoji + data.translations[transIdx].text;
          }
        });

        Accessibility.announce('Interface translated');
      }
    } catch (error) {
      console.error('Translation error:', error);
      CrowdViz.showToast('Translation service unavailable', 'warning');
    }
  }

  // Expose applyAction for inline onclick handlers
  return { init, applyAction };
})();

// Bootstrap the application
document.addEventListener('DOMContentLoaded', App.init);
