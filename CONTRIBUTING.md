# Contributing to VenueIQ

Thank you for your interest in contributing to VenueIQ! This document outlines our development standards and workflow.

## Development Setup

```bash
# Clone the repository
git clone <repo-url>
cd venueiq

# Install dependencies
npm install

# Copy environment template and add your API keys
cp .env.example .env

# Start development server (with hot-reload)
npm run dev
```

## API Keys

VenueIQ integrates with four Google Cloud services. Each requires its own API key:

| Variable | Service | Console |
|---|---|---|
| `GEMINI_API_KEY` | Google Gemini AI | [AI Studio](https://aistudio.google.com/apikey) |
| `GOOGLE_MAPS_API_KEY` | Maps JavaScript API | [Cloud Console](https://console.cloud.google.com/apis/credentials) |
| `GOOGLE_TRANSLATE_API_KEY` | Cloud Translation API | [Cloud Console](https://console.cloud.google.com/apis/credentials) |
| `GOOGLE_TTS_API_KEY` | Cloud Text-to-Speech API | [Cloud Console](https://console.cloud.google.com/apis/credentials) |

## Code Standards

### Style Guide

- **Language**: ES Modules (ESM) throughout — no CommonJS (`require`)
- **Formatting**: Prettier (see `.prettierrc`)
- **Linting**: ESLint 9+ flat config (see `eslint.config.js`)
- **Documentation**: JSDoc for all public functions with `@param`, `@returns`, `@throws`

### Architecture Patterns

- **Constants**: Use centralized enums from `src/utils/constants.js` — no magic strings/numbers
- **Errors**: Use the custom error hierarchy in `src/utils/errors.js` — no bare `throw new Error()`
- **Logging**: Use the structured logger from `src/utils/logger.js` — no raw `console.log`
- **Validation**: Use express-validator middleware — no manual parsing

### Naming Conventions

| Entity | Convention | Example |
|---|---|---|
| Files | `kebab-case.type.js` | `crowd-engine.service.js` |
| Functions | `camelCase` | `calculateOccupancy()` |
| Constants | `UPPER_SNAKE_CASE` | `MAX_ZONE_ID` |
| Enum objects | `PascalCase` | `RiskLevel` |
| CSS classes | `kebab-case` | `.zone-card` |

## Scripts

```bash
npm run dev          # Start dev server with hot-reload
npm run start        # Start production server
npm run test         # Run all tests with coverage
npm run test:unit    # Run unit tests only
npm run test:integration  # Run integration tests only
npm run test:a11y    # Run accessibility tests only
npm run lint         # Check for linting issues
npm run lint:fix     # Auto-fix linting issues
npm run format       # Format code with Prettier
```

## Testing

- **Framework**: Jest with ESM support
- **Structure**: `tests/unit/`, `tests/integration/`, `tests/accessibility/`
- **Coverage thresholds**: 75% lines, 65% branches, 75% functions
- **Naming**: Test files mirror source files (e.g., `crowd-engine.service.js` → `crowd-engine.test.js`)

### Writing Tests

```javascript
import { jest } from '@jest/globals'; // Required for ESM

describe('ServiceName', () => {
  test('should describe what the function does', () => {
    // Arrange
    const input = { ... };
    // Act
    const result = functionUnderTest(input);
    // Assert
    expect(result).toEqual(expected);
  });
});
```

## Accessibility (WCAG 2.1 AA)

All UI changes must maintain WCAG 2.1 AA compliance:

- Semantic HTML with proper heading hierarchy
- ARIA labels on all interactive elements
- Keyboard navigable (no mouse-only interactions)
- Color contrast ratio ≥ 4.5:1
- `prefers-reduced-motion` support
- Screen reader announcements via `aria-live` regions

## Pull Request Checklist

- [ ] Code follows the style guide
- [ ] All tests pass (`npm test`)
- [ ] ESLint reports zero errors (`npm run lint`)
- [ ] New features include tests
- [ ] JSDoc added for new public functions
- [ ] Accessibility tests updated for UI changes
- [ ] No hardcoded strings — use constants
- [ ] No `console.log` — use logger
