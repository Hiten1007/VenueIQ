/**
 * VenueIQ — Accessibility Tests
 * ================================
 * Validates WCAG 2.1 AA compliance requirements.
 * Checks for ARIA attributes, semantic HTML, and keyboard accessibility.
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

describe('Accessibility Compliance (WCAG 2.1 AA)', () => {
  let htmlContent;

  beforeAll(() => {
    const htmlPath = path.join(__dirname, '..', '..', 'public', 'index.html');
    htmlContent = fs.readFileSync(htmlPath, 'utf-8');
  });

  describe('Semantic HTML', () => {
    test('should have heading hierarchy', () => {
      expect(htmlContent).toContain('<h2');
      expect(htmlContent).toContain('<h3');
    });

    test('should use semantic landmarks', () => {
      expect(htmlContent).toContain('role="banner"');
      expect(htmlContent).toContain('role="main"');
      expect(htmlContent).toContain('role="navigation"');
      expect(htmlContent).toContain('role="complementary"');
    });

    test('should have proper document language', () => {
      expect(htmlContent).toMatch(/lang="en"/);
    });

    test('should have meta viewport', () => {
      expect(htmlContent).toContain('name="viewport"');
    });

    test('should have page title', () => {
      expect(htmlContent).toMatch(/<title>.*VenueIQ.*<\/title>/);
    });

    test('should have meta description', () => {
      expect(htmlContent).toContain('name="description"');
    });
  });

  describe('ARIA Attributes', () => {
    test('should have skip navigation link', () => {
      expect(htmlContent).toContain('class="skip-link"');
      expect(htmlContent).toContain('Skip to main content');
    });

    test('should have aria-labels on interactive elements', () => {
      expect(htmlContent).toContain('aria-label="Toggle dark/light mode"');
      expect(htmlContent).toContain('aria-label="Accessibility options"');
      expect(htmlContent).toContain('aria-label="Interface language"');
      expect(htmlContent).toContain('aria-label="Send message"');
    });

    test('should have aria-live regions for dynamic content', () => {
      expect(htmlContent).toContain('aria-live="polite"');
      expect(htmlContent).toContain('aria-live="assertive"');
    });

    test('should have sr-only labels for form inputs', () => {
      expect(htmlContent).toContain('class="sr-only"');
    });

    test('should have role="log" for dynamic feeds', () => {
      expect(htmlContent).toContain('role="log"');
    });

    test('should have role="status" for live announcer', () => {
      expect(htmlContent).toContain('role="status"');
    });
  });

  describe('Form Accessibility', () => {
    test('should have labels for all inputs', () => {
      expect(htmlContent).toContain('for="language-select"');
      expect(htmlContent).toContain('for="chat-input"');
    });

    test('should have appropriate input attributes', () => {
      expect(htmlContent).toContain('maxlength="1000"');
      expect(htmlContent).toContain('autocomplete="off"');
    });
  });

  describe('CSS Accessibility', () => {
    let cssContent;

    beforeAll(() => {
      const a11yCssPath = path.join(__dirname, '..', '..', 'public', 'css', 'accessibility.css');
      cssContent = fs.readFileSync(a11yCssPath, 'utf-8');
    });

    test('should have high contrast mode styles', () => {
      expect(cssContent).toContain('[data-high-contrast="true"]');
    });

    test('should have reduced motion support', () => {
      expect(cssContent).toContain('prefers-reduced-motion');
    });

    test('should have color-blind support', () => {
      expect(cssContent).toContain('[data-colorblind="true"]');
    });

    test('should have large text mode', () => {
      expect(cssContent).toContain('[data-large-text="true"]');
    });

    test('should have print styles', () => {
      expect(cssContent).toContain('@media print');
    });

    test('should have sr-only utility class', () => {
      expect(cssContent).toContain('.sr-only');
    });
  });

  describe('Keyboard Navigation', () => {
    let designCss;

    beforeAll(() => {
      const cssPath = path.join(__dirname, '..', '..', 'public', 'css', 'design-system.css');
      designCss = fs.readFileSync(cssPath, 'utf-8');
    });

    test('should have focus-visible styles', () => {
      expect(designCss).toContain(':focus-visible');
    });

    test('buttons should have focus styles', () => {
      const componentsCss = fs.readFileSync(
        path.join(__dirname, '..', '..', 'public', 'css', 'components.css'),
        'utf-8'
      );
      expect(componentsCss).toContain('.btn:focus-visible');
    });
  });

  describe('Color Contrast', () => {
    test('should use CSS variables for consistent theming', () => {
      expect(htmlContent).not.toMatch(/color:\s*[#][0-9a-f]{3,6}\s*[;]/i);
    });
  });

  describe('Interactive Elements', () => {
    test('all buttons should have accessible names via aria-label or visible text', () => {
      // Match full button tags including content: <button ...>content</button>
      const buttonRegex = /<button[^>]*>(.*?)<\/button>/gs;
      let match;
      while ((match = buttonRegex.exec(htmlContent)) !== null) {
        const fullTag = match[0];
        const innerContent = match[1].replace(/<[^>]+>/g, '').trim(); // Strip inner HTML tags
        const hasAriaLabel = fullTag.includes('aria-label');
        const hasVisibleText = innerContent.length > 0;
        expect(hasAriaLabel || hasVisibleText).toBe(true);
      }
    });

    test('should have unique IDs on key interactive elements', () => {
      const ids = [
        'chat-input', 'chat-send', 'chat-tts', 'theme-toggle',
        'a11y-toggle', 'language-select', 'venue-map', 'zones-container'
      ];
      ids.forEach((id) => {
        expect(htmlContent).toContain(`id="${id}"`);
      });
    });
  });

  // ============================================
  // Attendee Portal Accessibility
  // ============================================
  describe('Attendee Portal (attendee.html)', () => {
    let attendeeHtml;

    beforeAll(() => {
      const attendeePath = path.join(__dirname, '..', '..', 'public', 'attendee.html');
      attendeeHtml = fs.readFileSync(attendeePath, 'utf-8');
    });

    test('should have proper document language', () => {
      expect(attendeeHtml).toMatch(/lang="en"/);
    });

    test('should have page title', () => {
      expect(attendeeHtml).toMatch(/<title>.*VenueIQ.*<\/title>/);
    });

    test('should have meta viewport', () => {
      expect(attendeeHtml).toContain('name="viewport"');
    });

    test('should have meta description', () => {
      expect(attendeeHtml).toContain('name="description"');
    });

    test('should have aria-live region for emergency alerts', () => {
      expect(attendeeHtml).toContain('aria-live="assertive"');
    });

    test('should have aria-live region for screen reader announcements', () => {
      expect(attendeeHtml).toContain('aria-live="polite"');
    });

    test('should have role="banner" on header', () => {
      expect(attendeeHtml).toContain('role="banner"');
    });

    test('should have role="main" on content', () => {
      expect(attendeeHtml).toContain('role="main"');
    });

    test('should have role="alert" on emergency banner', () => {
      expect(attendeeHtml).toContain('role="alert"');
    });

    test('report buttons should have aria-labels', () => {
      expect(attendeeHtml).toContain('aria-label="Report area is clear"');
      expect(attendeeHtml).toContain('aria-label="Report queue is slow"');
      expect(attendeeHtml).toContain('aria-label="Report area is packed"');
    });

    test('concierge input should have label', () => {
      expect(attendeeHtml).toContain('for="concierge-input"');
    });

    test('should have sr-only class for hidden labels', () => {
      expect(attendeeHtml).toContain('class="sr-only"');
    });

    test('emergency dismiss button should have min 48px touch target in CSS', () => {
      const attendeeCssPath = path.join(__dirname, '..', '..', 'public', 'css', 'attendee.css');
      const attendeeCss = fs.readFileSync(attendeeCssPath, 'utf-8');
      expect(attendeeCss).toContain('min-height: 48px');
    });
  });
});
