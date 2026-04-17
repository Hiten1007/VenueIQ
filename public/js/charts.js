/**
 * VenueIQ — Google Charts Module
 * =================================
 * Renders real-time analytics using Google Charts API.
 *
 * Google Service: Google Charts
 *
 * @file charts.js
 */

/* global google, document */

const Charts = (() => {
  'use strict';

  /** @type {boolean} Whether Google Charts is loaded */
  let chartsLoaded = false;

  /** @type {Array<Array>} Historical occupancy data for line chart */
  let occupancyHistory = [];

  /** Maximum data points to display */
  const MAX_HISTORY = 30;

  /**
   * Initializes Google Charts and draws the initial chart.
   */
  function init() {
    if (typeof google !== 'undefined' && google.charts) {
      google.charts.load('current', { packages: ['corechart', 'gauge'] });
      google.charts.setOnLoadCallback(() => {
        chartsLoaded = true;
        drawEmptyChart();
        console.log('📊 Google Charts initialized');
      });
    } else {
      console.warn('Google Charts not available');
      renderFallbackChart();
    }
  }

  /**
   * Draws an empty chart as placeholder.
   */
  function drawEmptyChart() {
    const container = document.getElementById('analytics-chart');
    if (!container || !chartsLoaded) return;

    const data = google.visualization.arrayToDataTable([
      ['Time', 'Overall Occupancy %', 'Critical Zones'],
      ['--', 0, 0]
    ]);

    const options = getChartOptions();
    const chart = new google.visualization.AreaChart(container);
    chart.draw(data, options);
  }

  /**
   * Updates the chart with new zone data.
   * @param {Object} summary - Current venue summary
   * @param {Object[]} zones - Current zone states
   */
  function updateChart(summary, zones) {
    if (!chartsLoaded) {
      updateFallbackChart(summary, zones);
      return;
    }

    const container = document.getElementById('analytics-chart');
    if (!container) return;

    // Add new data point
    const now = new Date().toLocaleTimeString('en-US', {
      hour12: false,
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit'
    });

    occupancyHistory.push([
      now,
      Math.round(summary.overallOccupancy * 100),
      summary.criticalZones + summary.highRiskZones
    ]);

    // Trim history
    if (occupancyHistory.length > MAX_HISTORY) {
      occupancyHistory.shift();
    }

    // Build data table
    const header = ['Time', 'Occupancy %', 'High Risk Zones'];
    const dataArray = [header, ...occupancyHistory];
    const data = google.visualization.arrayToDataTable(dataArray);

    const options = getChartOptions();
    const chart = new google.visualization.AreaChart(container);
    chart.draw(data, options);
  }

  /**
   * Returns chart styling options matching VenueIQ's dark theme.
   * @returns {Object} Google Charts options
   */
  function getChartOptions() {
    const isDark = document.documentElement.getAttribute('data-theme') !== 'light';

    return {
      backgroundColor: 'transparent',
      chartArea: { left: 50, top: 20, right: 20, bottom: 40, width: '90%', height: '75%' },
      colors: ['#4f6ef7', '#ff4757'],
      legend: {
        position: 'bottom',
        textStyle: { color: isDark ? '#8892b0' : '#4a5568', fontSize: 11 }
      },
      hAxis: {
        textStyle: { color: isDark ? '#5a6484' : '#a0aec0', fontSize: 10 },
        gridlines: { color: isDark ? '#1a1f3a' : '#edf0f5' },
        showTextEvery: 5
      },
      vAxis: {
        textStyle: { color: isDark ? '#5a6484' : '#a0aec0', fontSize: 10 },
        gridlines: { color: isDark ? '#1a1f3a' : '#edf0f5' },
        minValue: 0,
        maxValue: 100
      },
      areaOpacity: 0.1,
      curveType: 'function',
      lineWidth: 2,
      pointSize: 0,
      animation: { duration: 300, easing: 'out' },
      tooltip: {
        textStyle: { fontSize: 12 },
        showColorCode: true
      }
    };
  }

  /**
   * Renders a fallback when Google Charts is unavailable.
   */
  function renderFallbackChart() {
    const container = document.getElementById('analytics-chart');
    if (!container) return;

    container.innerHTML = `
      <div style="display:flex;align-items:center;justify-content:center;height:100%;
                  color:var(--text-tertiary);font-size:var(--font-size-sm);">
        <div id="fallback-chart-content" style="width:100%;padding:var(--space-md);">
          <p style="text-align:center;">Real-time analytics loading...</p>
        </div>
      </div>
    `;
  }

  /**
   * Updates the fallback chart display.
   * @param {Object} summary - Venue summary
   * @param {Object[]} zones - Zone data
   */
  function updateFallbackChart(summary, zones) {
    const container = document.getElementById('fallback-chart-content');
    if (!container) return;

    const maxBar = 100;
    container.innerHTML = zones.map((zone) => {
      const pct = Math.round(zone.occupancy * 100);
      const color = { SAFE: '#00d4aa', MODERATE: '#ff9f43', HIGH: '#ff6b6b', CRITICAL: '#ff4757' }[zone.riskLevel];

      return `
        <div style="display:flex;align-items:center;gap:8px;margin-bottom:6px;">
          <span style="min-width:120px;font-size:11px;color:var(--text-secondary);text-align:right;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${zone.name}</span>
          <div style="flex:1;height:14px;background:var(--bg-tertiary);border-radius:7px;overflow:hidden;">
            <div style="width:${pct}%;height:100%;background:${color};border-radius:7px;transition:width 0.3s;"></div>
          </div>
          <span style="min-width:35px;font-size:11px;font-weight:600;color:${color};">${pct}%</span>
        </div>
      `;
    }).join('');
  }

  return { init, updateChart };
})();
