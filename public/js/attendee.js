/**
 * VenueIQ — Attendee Portal Module
 * ====================================
 * Frontend logic for the mobile attendee experience.
 * Connects to the same WebSocket as the operator dashboard
 * and uses audience-specific REST endpoints.
 *
 * @file attendee.js
 */

/* global document, window, WebSocket, fetch, navigator, crypto, sessionStorage */

const Attendee = (() => {
  'use strict';

  /** @type {WebSocket|null} */
  let ws = null;

  /** @type {string} Anonymous session ID */
  let sessionId = '';

  /** @type {number|null} Current zone ID (from QR or picker) */
  let currentZone = null;

  /** @type {string} Preferred language */
  let language = 'en';

  /** @type {number} Reconnection attempts */
  let reconnectAttempts = 0;

  /** Category icon map */
  const CATEGORY_ICONS = {
    food: '🍔', restroom: '🚻', exit: '🚪',
    entrance: '🚶', seating: '💺', vip: '⭐', general: '📍'
  };

  /** Crowd level CSS class map */
  const CROWD_CLASS = {
    'Quiet': 'quiet', 'Moderate': 'moderate', 'Busy': 'busy', 'Very Busy': 'very-busy'
  };

  // ============================================
  // Initialization
  // ============================================
  function init() {
    console.log('🏟️ VenueIQ Attendee Portal initializing...');

    // Generate or restore session ID
    sessionId = sessionStorage.getItem('venueiq_session') || crypto.randomUUID();
    sessionStorage.setItem('venueiq_session', sessionId);

    // Read URL parameters
    const params = new URLSearchParams(window.location.search);
    const zoneParam = parseInt(params.get('zone'), 10);
    const langParam = params.get('lang');

    if (langParam) {
      language = langParam;
      const langSelect = document.getElementById('lang-select');
      if (langSelect) langSelect.value = langParam;
    }

    // If zone from QR code, auto-check-in
    if (zoneParam && zoneParam >= 1 && zoneParam <= 20) {
      currentZone = zoneParam;
      performCheckIn(zoneParam);
    } else {
      showZonePicker();
    }

    // Set up event listeners
    setupReportButtons();
    setupConcierge();
    setupEmergencyDismiss();
    setupLanguageSelector();

    // Fetch initial data
    fetchWaitTimes();
    fetchSuggestion();

    // Connect WebSocket for live updates
    connectWebSocket();

    // Periodic refresh as fallback
    setInterval(fetchWaitTimes, 10000);
    setInterval(fetchSuggestion, 15000);

    // Cleanup on page close
    window.addEventListener('beforeunload', () => {
      if (sessionId) {
        const data = JSON.stringify({ sessionId });
        navigator.sendBeacon('/api/audience/checkout', new Blob([data], { type: 'application/json' }));
      }
    });

    console.log('🏟️ Attendee Portal ready');
  }

  // ============================================
  // Check-in
  // ============================================
  async function performCheckIn(zoneId) {
    currentZone = zoneId;
    updateZoneBadge(zoneId);

    try {
      await fetch('/api/audience/checkin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sessionId, zoneId, language })
      });
    } catch (e) {
      console.error('Check-in failed:', e);
    }
  }

  function updateZoneBadge(zoneId) {
    const label = document.getElementById('zone-label');
    if (label) label.textContent = `Zone ${zoneId}`;
  }

  function showZonePicker() {
    const section = document.getElementById('zone-picker-section');
    const picker = document.getElementById('zone-picker');
    if (!section || !picker) return;

    section.style.display = 'block';

    // Fetch zones to build picker
    fetch('/api/crowd/zones')
      .then((r) => r.json())
      .then((data) => {
        picker.innerHTML = data.zones.map((z) => {
          const icon = CATEGORY_ICONS[z.category] || '📍';
          return `<button class="zone-picker__btn" data-zone="${z.id}" aria-label="${z.name}">
            ${icon} ${z.name.split('(')[0].trim()}
          </button>`;
        }).join('');

        picker.addEventListener('click', (e) => {
          const btn = e.target.closest('[data-zone]');
          if (!btn) return;
          const zoneId = parseInt(btn.dataset.zone, 10);

          // Update active state
          picker.querySelectorAll('.zone-picker__btn').forEach((b) => b.classList.remove('active'));
          btn.classList.add('active');

          performCheckIn(zoneId);
          section.style.display = 'none';
          showToast(`📍 Checked in to Zone ${zoneId}`);
        });
      });
  }

  // ============================================
  // Wait Times
  // ============================================
  async function fetchWaitTimes() {
    try {
      const res = await fetch('/api/audience/waits');
      const data = await res.json();
      renderWaitTimes(data.zones);
    } catch (e) {
      console.error('Wait times fetch error:', e);
    }
  }

  function renderWaitTimes(zones) {
    const grid = document.getElementById('wait-grid');
    if (!grid) return;

    // Sort: shortest wait first
    const sorted = [...zones].sort((a, b) => a.waitMinutes - b.waitMinutes);

    grid.innerHTML = sorted.map((z) => {
      const icon = CATEGORY_ICONS[z.category] || '📍';
      const crowdClass = CROWD_CLASS[z.crowdLevel] || 'moderate';
      const isCurrentZone = z.zoneId === currentZone;
      const pulseText = z.pulse ? getPulseText(z.pulse) : '';

      return `
        <div class="wait-card wait-card--${crowdClass}" role="listitem"
             data-zone-id="${z.zoneId}"
             aria-label="${z.zoneName}: ${z.waitMinutes} minute wait, ${z.crowdLevel}"
             ${isCurrentZone ? 'style="border: 1px solid var(--accent-primary);"' : ''}>
          <div class="wait-card__icon">${icon}</div>
          <div class="wait-card__info">
            <div class="wait-card__name">${z.zoneName}${isCurrentZone ? ' 📍' : ''}</div>
            <div class="wait-card__crowd">${z.crowdLevel}${pulseText ? ` • ${  pulseText}` : ''}${z.trackedAttendees > 0 ? ` • 📱${z.trackedAttendees}` : ''}</div>
          </div>
          <div class="wait-card__time">
            <div class="wait-card__minutes">${z.waitMinutes}</div>
            <div class="wait-card__unit">min</div>
          </div>
        </div>
      `;
    }).join('');
  }

  function getPulseText(pulse) {
    if (pulse.dominant === 'area_packed') return '😟 Packed';
    if (pulse.dominant === 'queue_slow') return '🐌 Slow';
    if (pulse.dominant === 'all_clear') return '😊 Clear';
    return '';
  }

  // ============================================
  // Smart Suggestion
  // ============================================
  async function fetchSuggestion() {
    try {
      // Fetch best options for different categories
      const [foodRes, restroomRes, exitRes] = await Promise.allSettled([
        fetch('/api/audience/best-option?type=food').then((r) => r.json()),
        fetch('/api/audience/best-option?type=restroom').then((r) => r.json()),
        fetch('/api/audience/best-option?type=exit').then((r) => r.json())
      ]);

      const suggestions = [];
      if (foodRes.status === 'fulfilled' && foodRes.value.recommendation) {
        const r = foodRes.value.recommendation;
        suggestions.push({ icon: '🍕', title: `Shortest food queue: ${r.zoneName}`, text: `${r.waitMinutes} min wait • ${r.crowdLevel}`, badge: r.crowdLevel });
      }
      if (restroomRes.status === 'fulfilled' && restroomRes.value.recommendation) {
        const r = restroomRes.value.recommendation;
        suggestions.push({ icon: '🚻', title: `Quietest restroom: ${r.zoneName}`, text: `${r.waitMinutes} min wait • ${r.crowdLevel}`, badge: r.crowdLevel });
      }
      if (exitRes.status === 'fulfilled' && exitRes.value.recommendation) {
        const r = exitRes.value.recommendation;
        suggestions.push({ icon: '🚪', title: `Clearest exit: ${r.zoneName}`, text: `${r.waitMinutes} min wait • ${r.crowdLevel}`, badge: r.crowdLevel });
      }

      // Pick the best suggestion (most useful = least crowded option)
      if (suggestions.length > 0) {
        const best = suggestions[0]; // food first as most common need
        renderSuggestion(best);
      }
    } catch (e) {
      console.error('Suggestion fetch error:', e);
    }
  }

  function renderSuggestion(suggestion) {
    const icon = document.getElementById('suggestion-icon');
    const title = document.getElementById('suggestion-title');
    const text = document.getElementById('suggestion-text');
    const badge = document.getElementById('suggestion-badge');
    const badgeText = document.getElementById('suggestion-badge-text');

    if (icon) icon.textContent = suggestion.icon;
    if (title) title.textContent = suggestion.title;
    if (text) text.textContent = suggestion.text;
    if (badge && badgeText) {
      badge.style.display = 'inline-flex';
      badgeText.textContent = `✨ ${suggestion.badge}`;
    }
  }

  // ============================================
  // Quick Report Buttons
  // ============================================
  function setupReportButtons() {
    document.querySelectorAll('.report-btn').forEach((btn) => {
      btn.addEventListener('click', () => handleReport(btn));
    });
  }

  async function handleReport(btn) {
    if (!currentZone) {
      showToast('📍 Select your zone first');
      showZonePicker();
      return;
    }

    const condition = btn.dataset.condition;

    // Visual feedback immediately
    btn.classList.add('report-btn--sent');
    const originalHTML = btn.innerHTML;
    btn.innerHTML = '<span class="report-btn__icon">✅</span>Sent!';

    try {
      const res = await fetch('/api/audience/report', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sessionId, zoneId: currentZone, condition })
      });

      const data = await res.json();
      if (!data.success) {
        showToast(data.error || 'Please wait before reporting again');
      } else {
        showToast('✅ Report sent — thank you!');
        announce('Crowd report submitted');
      }
    } catch (_e) {
      showToast('Failed to send report');
    }

    // Reset button after 3 seconds
    setTimeout(() => {
      btn.classList.remove('report-btn--sent');
      btn.innerHTML = originalHTML;
    }, 3000);
  }

  // ============================================
  // AI Concierge
  // ============================================
  function setupConcierge() {
    const input = document.getElementById('concierge-input');
    const sendBtn = document.getElementById('concierge-send');

    if (sendBtn) sendBtn.addEventListener('click', handleConciergeSend);
    if (input) {
      input.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
          e.preventDefault();
          handleConciergeSend();
        }
      });
    }
  }

  async function handleConciergeSend() {
    const input = document.getElementById('concierge-input');
    const prompt = input.value.trim();
    if (!prompt) return;

    addConciergeMsg(prompt, 'user');
    input.value = '';

    const loadingId = addConciergeMsg('Thinking...', 'system');

    try {
      const res = await fetch('/api/ai/chat?mode=attendee', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt })
      });

      const data = await res.json();
      removeConciergeMsg(loadingId);
      addConciergeMsg(data.response, 'ai');
    } catch (_e) {
      removeConciergeMsg(loadingId);
      addConciergeMsg('Sorry, could not reach the AI. Try again!', 'ai');
    }
  }

  function addConciergeMsg(text, type) {
    const container = document.getElementById('concierge-messages');
    if (!container) return '';

    const id = `cmsg-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`;
    const div = document.createElement('div');
    div.id = id;
    div.className = `concierge__msg concierge__msg--${type}`;
    div.innerHTML = text.replace(/\n/g, '<br>');
    container.appendChild(div);
    container.scrollTop = container.scrollHeight;
    return id;
  }

  function removeConciergeMsg(id) {
    const el = document.getElementById(id);
    if (el) el.remove();
  }

  // ============================================
  // Emergency Handling
  // ============================================
  function setupEmergencyDismiss() {
    const btn = document.getElementById('emergency-dismiss');
    if (btn) {
      btn.addEventListener('click', () => {
        const banner = document.getElementById('emergency-banner');
        if (banner) banner.classList.remove('active');
      });
    }
  }

  function showEmergency(message) {
    const banner = document.getElementById('emergency-banner');
    const text = document.getElementById('emergency-text');
    if (banner && text) {
      text.textContent = message;
      banner.classList.add('active');
      announce(`Emergency alert: ${  message}`);

      // Try browser TTS for emergency
      if ('speechSynthesis' in window) {
        const utterance = new SpeechSynthesisUtterance(message);
        utterance.rate = 0.8;
        utterance.volume = 1;
        window.speechSynthesis.speak(utterance);
      }
    }
  }

  // ============================================
  // WebSocket
  // ============================================
  function connectWebSocket() {
    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const wsUrl = `${protocol}//${window.location.host}/ws`;

    try {
      ws = new WebSocket(wsUrl);

      ws.onopen = () => {
        console.log('🔌 WebSocket connected (attendee)');
        reconnectAttempts = 0;
      };

      ws.onmessage = (event) => {
        try {
          const msg = JSON.parse(event.data);
          handleWSMessage(msg);
        } catch (e) {
          console.error('WS parse error:', e);
        }
      };

      ws.onclose = () => {
        if (reconnectAttempts < 8) {
          const delay = Math.min(1000 * Math.pow(2, reconnectAttempts), 30000);
          reconnectAttempts++;
          setTimeout(connectWebSocket, delay);
        }
      };

      ws.onerror = () => {};
    } catch (e) {
      console.error('WS connection failed:', e);
    }
  }

  function handleWSMessage(msg) {
    switch (msg.type) {
      case 'INITIAL_STATE':
      case 'CROWD_UPDATE':
        // Update wait times from live data
        if (msg.data && msg.data.zones) {
          // Convert operator zone format to attendee wait format
          const waitData = msg.data.zones.map((z) => ({
            zoneId: z.id,
            zoneName: z.name,
            category: z.category || 'general',
            waitMinutes: z.avgWaitMinutes,
            crowdLevel: z.occupancy < 0.4 ? 'Quiet' : z.occupancy < 0.65 ? 'Moderate' : z.occupancy < 0.85 ? 'Busy' : 'Very Busy',
            occupancy: z.occupancy,
            riskLevel: z.riskLevel,
            trackedAttendees: z.trackedAttendees || 0,
            pulse: z.crowdPulse || null
          }));
          renderWaitTimes(waitData);
        }
        break;

      case 'EMERGENCY_ALERT':
        if (msg.data && msg.data.message) {
          showEmergency(msg.data.message);
        }
        break;

      default:
        break;
    }
  }

  // ============================================
  // Language
  // ============================================
  function setupLanguageSelector() {
    const select = document.getElementById('lang-select');
    if (select) {
      select.addEventListener('change', async (e) => {
        language = e.target.value;
        if (language === 'en') return;

        try {
          const texts = ['Live Wait Times', 'AI Concierge', 'How is it around you?', 'All Clear', 'Queue Slow', 'Packed'];
          const res = await fetch('/api/venue/translate-batch', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ texts, targetLang: language })
          });
          const data = await res.json();
          if (data.translations) {
            showToast('🌐 Translated');
          }
        } catch (e) {
          console.error('Translation error:', e);
        }
      });
    }
  }

  // ============================================
  // Utilities
  // ============================================
  function showToast(message) {
    const toast = document.createElement('div');
    toast.className = 'attendee-toast';
    toast.textContent = message;
    document.body.appendChild(toast);
    setTimeout(() => {
      toast.style.opacity = '0';
      toast.style.transition = 'opacity 0.3s';
      setTimeout(() => toast.remove(), 300);
    }, 2500);
  }

  function announce(message) {
    const el = document.getElementById('live-announcer');
    if (el) el.textContent = message;
  }

  return { init };
})();

document.addEventListener('DOMContentLoaded', Attendee.init);
