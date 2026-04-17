/**
 * VenueIQ — Accessibility Module
 * =================================
 * WCAG 2.1 AA compliance: theme toggling, high contrast,
 * keyboard navigation, and screen reader announcements.
 *
 * @file accessibility.js
 */

/* global document, window, localStorage */

const Accessibility = (() => {
  'use strict';

  /** State */
  let highContrast = false;
  let largeText = false;

  /**
   * Initializes accessibility features.
   * Restores user preferences from localStorage.
   */
  function init() {
    // Restore preferences
    const savedTheme = localStorage.getItem('venueiq-theme');
    if (savedTheme === 'light') {
      document.documentElement.setAttribute('data-theme', 'light');
    }

    highContrast = localStorage.getItem('venueiq-high-contrast') === 'true';
    if (highContrast) {
      document.documentElement.setAttribute('data-high-contrast', 'true');
    }

    largeText = localStorage.getItem('venueiq-large-text') === 'true';
    if (largeText) {
      document.documentElement.setAttribute('data-large-text', 'true');
    }

    // Set up keyboard navigation detection
    document.addEventListener('keydown', handleKeyboardNav);
    document.addEventListener('mousedown', () => {
      document.body.classList.remove('keyboard-nav');
    });

    // Theme toggle
    const themeBtn = document.getElementById('theme-toggle');
    if (themeBtn) {
      themeBtn.addEventListener('click', toggleTheme);
    }

    // Accessibility toggle
    const a11yBtn = document.getElementById('a11y-toggle');
    if (a11yBtn) {
      a11yBtn.addEventListener('click', toggleAccessibilityMenu);
    }

    console.log('♿ Accessibility module initialized');
  }

  /**
   * Toggles between dark and light themes.
   */
  function toggleTheme() {
    const html = document.documentElement;
    const current = html.getAttribute('data-theme');
    const next = current === 'dark' ? 'light' : 'dark';

    html.setAttribute('data-theme', next);
    localStorage.setItem('venueiq-theme', next);

    const btn = document.getElementById('theme-toggle');
    if (btn) {
      btn.textContent = next === 'dark' ? '🌙' : '☀️';
    }

    announce(`Theme switched to ${next} mode`);
  }

  /**
   * Toggles high contrast mode.
   */
  function toggleHighContrast() {
    highContrast = !highContrast;
    document.documentElement.setAttribute('data-high-contrast', String(highContrast));
    localStorage.setItem('venueiq-high-contrast', String(highContrast));
    announce(`High contrast mode ${highContrast ? 'enabled' : 'disabled'}`);
  }

  /**
   * Toggles large text mode.
   */
  function toggleLargeText() {
    largeText = !largeText;
    document.documentElement.setAttribute('data-large-text', String(largeText));
    localStorage.setItem('venueiq-large-text', String(largeText));
    announce(`Large text mode ${largeText ? 'enabled' : 'disabled'}`);
  }

  /**
   * Shows/hides the accessibility options menu.
   */
  function toggleAccessibilityMenu() {
    let menu = document.getElementById('a11y-menu');

    if (menu) {
      menu.remove();
      return;
    }

    menu = document.createElement('div');
    menu.id = 'a11y-menu';
    menu.setAttribute('role', 'menu');
    menu.setAttribute('aria-label', 'Accessibility options');
    menu.style.cssText = `
      position: fixed; top: 72px; right: 16px; z-index: 100;
      background: var(--bg-secondary); border: 1px solid var(--glass-border);
      border-radius: var(--radius-md); padding: 12px;
      box-shadow: var(--shadow-lg); min-width: 200px;
    `;

    const options = [
      { label: `${highContrast ? '✅' : '⬜'} High Contrast`, action: toggleHighContrast },
      { label: `${largeText ? '✅' : '⬜'} Large Text`, action: toggleLargeText }
    ];

    options.forEach((opt) => {
      const btn = document.createElement('button');
      btn.className = 'btn btn--ghost';
      btn.style.cssText = 'width:100%;text-align:left;margin-bottom:4px;';
      btn.textContent = opt.label;
      btn.setAttribute('role', 'menuitem');
      btn.addEventListener('click', () => {
        opt.action();
        menu.remove();
        toggleAccessibilityMenu(); // Reopen with updated state
      });
      menu.appendChild(btn);
    });

    document.body.appendChild(menu);

    // Close on outside click
    const closeHandler = (e) => {
      if (!menu.contains(e.target) && e.target.id !== 'a11y-toggle') {
        menu.remove();
        document.removeEventListener('click', closeHandler);
      }
    };
    setTimeout(() => document.addEventListener('click', closeHandler), 100);
  }

  /**
   * Detects keyboard navigation and adds focus styles.
   * @param {KeyboardEvent} e
   */
  function handleKeyboardNav(e) {
    if (e.key === 'Tab') {
      document.body.classList.add('keyboard-nav');
    }
  }

  /**
   * Announces a message to screen readers via live region.
   * @param {string} message - The message to announce
   */
  function announce(message) {
    const announcer = document.getElementById('live-announcer');
    if (announcer) {
      announcer.textContent = '';
      setTimeout(() => {
        announcer.textContent = message;
      }, 50);
    }
  }

  return { init, toggleTheme, toggleHighContrast, toggleLargeText, announce };
})();
