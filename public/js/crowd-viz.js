/**
 * VenueIQ — Crowd Visualization Module
 * =======================================
 * Renders zone cards, KPI stats, predictions, and alerts.
 * Updates the DOM efficiently with real-time data.
 *
 * @file crowd-viz.js
 */

/* global document, Accessibility */

const CrowdViz = (() => {
  'use strict';

  /** Previous state for trend comparison */
  let previousSummary = null;

  /**
   * Updates the KPI stat cards with latest summary data.
   * @param {Object} summary - Venue summary from API
   */
  function updateStats(summary) {
    // Total Visitors
    animateValue('kpi-visitors', summary.totalVisitors);

    // Occupancy percentage
    const occupancyPct = Math.round(summary.overallOccupancy * 100);
    const kpiOcc = document.getElementById('kpi-occupancy');
    if (kpiOcc) kpiOcc.textContent = `${occupancyPct}%`;

    // Average wait
    const kpiWait = document.getElementById('kpi-wait');
    if (kpiWait) kpiWait.textContent = `${summary.avgWaitMinutes}m`;

    // Active alerts
    const kpiAlerts = document.getElementById('kpi-alerts');
    if (kpiAlerts) kpiAlerts.textContent = summary.activeAlerts;

    // Live tracked attendees
    const kpiAttendees = document.getElementById('kpi-attendees');
    if (kpiAttendees) {
      const tracked = summary.totalTrackedAttendees || 0;
      animateValue('kpi-attendees', tracked);
    }

    // Trends
    if (previousSummary) {
      updateTrend('kpi-visitors-trend', summary.totalVisitors, previousSummary.totalVisitors);
      updateTrend('kpi-occupancy-trend', occupancyPct, Math.round(previousSummary.overallOccupancy * 100));
      updateTrend('kpi-wait-trend', summary.avgWaitMinutes, previousSummary.avgWaitMinutes);
    }

    previousSummary = { ...summary };
  }

  /**
   * Animates a number counting up to a target value.
   * @param {string} elementId - Target element ID
   * @param {number} target - Target value
   */
  function animateValue(elementId, target) {
    const el = document.getElementById(elementId);
    if (!el) return;

    const current = parseInt(el.textContent.replace(/,/g, ''), 10) || 0;
    const diff = target - current;
    const steps = 20;
    const increment = diff / steps;
    let step = 0;

    const timer = setInterval(() => {
      step++;
      const value = Math.round(current + increment * step);
      el.textContent = value.toLocaleString();
      if (step >= steps) {
        el.textContent = target.toLocaleString();
        clearInterval(timer);
      }
    }, 30);
  }

  /**
   * Updates a trend indicator based on value change.
   * @param {string} elementId - Trend element ID
   * @param {number} current - Current value
   * @param {number} previous - Previous value
   */
  function updateTrend(elementId, current, previous) {
    const el = document.getElementById(elementId);
    if (!el) return;

    const diff = current - previous;
    el.className = 'stat-card__trend';

    if (diff > 0) {
      el.classList.add('stat-card__trend--up');
      el.innerHTML = `<span>↑</span> +${diff}`;
    } else if (diff < 0) {
      el.classList.add('stat-card__trend--down');
      el.innerHTML = `<span>↓</span> ${diff}`;
    } else {
      el.classList.add('stat-card__trend--stable');
      el.innerHTML = `<span>→</span> Stable`;
    }
  }

  /**
   * Renders zone cards with occupancy, flow metrics, and action buttons.
   * @param {Object[]} zones - Array of zone state objects
   */
  function renderZones(zones) {
    const container = document.getElementById('zones-container');
    if (!container) return;

    container.innerHTML = zones.map((zone) => {
      const pct = Math.round(zone.occupancy * 100);
      const riskClass = zone.riskLevel.toLowerCase();
      const flowDir = zone.netFlow > 0 ? '↑' : zone.netFlow < 0 ? '↓' : '→';

      return `
        <article class="card zone-card" data-risk="${zone.riskLevel}" data-zone-id="${zone.id}"
                 role="region" aria-label="${zone.name} zone status">
          <div class="card__header">
            <span class="zone-card__name">${zone.name}</span>
            <span class="badge badge--${riskClass}" aria-label="Risk level: ${zone.riskLevel}">${zone.riskLevel}</span>
          </div>

          <div class="zone-card__metrics">
            <div class="zone-card__metric">
              <div class="zone-card__metric-value">${pct}%</div>
              <div class="zone-card__metric-label">Occupancy</div>
            </div>
            <div class="zone-card__metric">
              <div class="zone-card__metric-value">${zone.currentCount}</div>
              <div class="zone-card__metric-label">People</div>
            </div>
            <div class="zone-card__metric">
              <div class="zone-card__metric-value">${zone.avgWaitMinutes}m</div>
              <div class="zone-card__metric-label">Wait Time</div>
            </div>
            <div class="zone-card__metric">
              <div class="zone-card__metric-value">${flowDir} ${Math.abs(zone.netFlow)}</div>
              <div class="zone-card__metric-label">Net Flow</div>
            </div>
          </div>
          ${zone.trackedAttendees > 0 || zone.crowdPulse ? `
          <div style="display:flex;gap:var(--space-sm);flex-wrap:wrap;margin-top:var(--space-xs);margin-bottom:var(--space-sm);">
            ${zone.trackedAttendees > 0 ? `<span class="badge badge--safe" style="font-size:10px;">📱 ${zone.trackedAttendees} tracked</span>` : ''}
            ${zone.crowdPulse ? `<span class="badge badge--${zone.crowdPulse.sentiment === 'negative' ? 'critical' : zone.crowdPulse.sentiment === 'warning' ? 'moderate' : 'safe'}" style="font-size:10px;">${zone.crowdPulse.dominant === 'area_packed' ? '😟 Packed' : zone.crowdPulse.dominant === 'queue_slow' ? '🐌 Slow' : '😊 Clear'} (${zone.crowdPulse.total} reports)</span>` : ''}
          </div>
          ` : ''}

          <div class="progress" aria-label="Occupancy: ${pct}%">
            <div class="progress__bar progress__bar--${riskClass}"
                 style="width: ${pct}%"
                 role="progressbar"
                 aria-valuenow="${pct}"
                 aria-valuemin="0"
                 aria-valuemax="100"></div>
          </div>

          ${zone.riskLevel !== 'SAFE' ? `
          <div class="zone-card__actions">
            <button class="btn btn--sm btn--secondary" onclick="App.applyAction(${zone.id}, 'redirect')"
                    aria-label="Redirect traffic from ${zone.name}">Redirect</button>
            <button class="btn btn--sm btn--secondary" onclick="App.applyAction(${zone.id}, 'deploy_staff')"
                    aria-label="Deploy staff to ${zone.name}">Deploy Staff</button>
            ${zone.riskLevel === 'CRITICAL' ? `
            <button class="btn btn--sm btn--danger" onclick="App.applyAction(${zone.id}, 'restrict')"
                    aria-label="Restrict entry to ${zone.name}">Restrict</button>
            ` : ''}
          </div>
          ` : ''}
        </article>
      `;
    }).join('');
  }

  /**
   * Renders alerts in the alert feed.
   * @param {Object[]} alerts - Array of alert objects
   */
  function renderAlerts(alerts) {
    const container = document.getElementById('alert-list');
    const countBadge = document.getElementById('alert-count');
    if (!container) return;

    if (alerts.length === 0) return;

    // Prepend new alerts at the top
    const html = alerts.map((alert) => {
      const time = new Date(alert.timestamp).toLocaleTimeString('en-US', {
        hour12: false,
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit'
      });
      const riskClass = alert.currentRisk.toLowerCase();

      return `
        <div class="alert-item alert-item--${riskClass}" role="listitem"
             aria-label="Alert: ${alert.zoneName} at ${alert.currentRisk} risk">
          <span class="alert-item__time">${time}</span>
          <div>
            <div class="alert-item__text">${alert.message}</div>
            ${alert.actions ? `<div style="font-size:var(--font-size-xs);color:var(--text-tertiary);margin-top:4px;">
              ${alert.actions.slice(0, 2).join(' • ')}
            </div>` : ''}
          </div>
        </div>
      `;
    }).join('');

    // Check if it's the initial "no alerts" message
    if (container.querySelector('p')) {
      container.innerHTML = '';
    }

    container.insertAdjacentHTML('afterbegin', html);

    // Keep max 20 alerts visible
    const items = container.querySelectorAll('.alert-item');
    if (items.length > 20) {
      for (let i = 20; i < items.length; i++) {
        items[i].remove();
      }
    }

    if (countBadge) {
      const total = container.querySelectorAll('.alert-item').length;
      countBadge.textContent = total;
    }

    // Announce to screen readers
    if (alerts.length > 0) {
      Accessibility.announce(`${alerts.length} new alert${alerts.length > 1 ? 's' : ''}: ${alerts[0].message}`);
    }
  }

  /**
   * Renders prediction results.
   * @param {Object[]} predictions - Prediction data
   */
  function renderPredictions(predictions) {
    const container = document.getElementById('predictions-list');
    if (!container) return;

    const warnings = predictions.filter(
      (p) => p.predictedRisk === 'CRITICAL' || p.predictedRisk === 'HIGH'
    );

    if (warnings.length === 0) {
      container.innerHTML = `
        <div style="text-align:center;padding:var(--space-md);color:var(--risk-safe);font-size:var(--font-size-sm);">
          ✅ No congestion predicted in the next 15 minutes
        </div>
      `;
      return;
    }

    container.innerHTML = warnings.map((pred) => {
      const pct = Math.round(pred.predictedOccupancy * 100);
      const riskClass = pred.predictedRisk.toLowerCase();
      const trendIcon = { RISING: '📈', FALLING: '📉', STABLE: '➡️' }[pred.trend];
      const confidence = Math.round(pred.confidence * 100);

      return `
        <div class="alert-item alert-item--${riskClass}" role="listitem">
          <span style="font-size:1.2em;">${trendIcon}</span>
          <div>
            <div style="font-weight:600;font-size:var(--font-size-sm);color:var(--text-primary);">
              ${pred.zoneName}
            </div>
            <div style="font-size:var(--font-size-xs);color:var(--text-secondary);">
              Predicted: ${pct}% occupancy (${pred.predictedRisk}) • ${confidence}% confidence
            </div>
          </div>
        </div>
      `;
    }).join('');
  }

  /**
   * Shows a toast notification.
   * @param {string} message - Toast message
   * @param {string} [type='success'] - Toast type: 'success', 'warning', 'danger'
   * @param {number} [duration=4000] - Duration in ms
   */
  function showToast(message, type = 'success', duration = 4000) {
    const container = document.getElementById('toast-container');
    if (!container) return;

    const toast = document.createElement('div');
    toast.className = `toast toast--${type}`;
    toast.setAttribute('role', 'alert');
    toast.textContent = message;

    container.appendChild(toast);

    setTimeout(() => {
      toast.style.animation = 'slideOut 0.3s ease-out forwards';
      setTimeout(() => toast.remove(), 300);
    }, duration);
  }

  return {
    updateStats,
    renderZones,
    renderAlerts,
    renderPredictions,
    showToast
  };
})();
