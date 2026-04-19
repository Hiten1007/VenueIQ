# 🏟️ VenueIQ — AI-Powered Smart Venue Experience Platform

> **An intelligent, real-time venue management system that uses Google AI and Maps to predict crowd congestion, optimize attendee flow, provide personalized navigation, and ensure safety.**

## 🎯 Chosen Vertical

**Smart Venue & Event Experience Management** — Designed to improve the physical event experience for attendees at large-scale venues (stadiums, concert halls, metro stations).

---

## 🧠 Approach & Logic

VenueIQ implements a **two-sided crowd control system** — serving both venue operators and attendees:

```
📡 Input → 🔍 Analysis → 🧠 Decision → ✅ Feedback
  ↑                                         ↓
📱 Attendee Reports ←── AI Concierge ───── 📊 Live Wait Times
```

**Operator Side (Dashboard):**
1. **Input**: Simulated sensor feeds provide real-time crowd density, inflow, and outflow data per zone.
2. **Analysis**: The engine evaluates net-inflow trends and categorizes zones into SAFE, MODERATE, HIGH, or CRITICAL risk levels.
3. **Decision**: Google Gemini AI generates targeted crowd management recommendations. A rule-based engine also provides deterministic alerts and actions.
4. **Feedback**: Operators apply actions (redirect traffic, deploy staff, restrict entry), and the system rebalances — showing immediate impact.

**Attendee Side (Mobile Portal):**
1. **Check-in**: Attendees scan a QR code or pick their zone — no app download, no login.
2. **Value Exchange**: In return, they get live wait times, AI concierge ("Where's the shortest food queue?"), and emergency alerts.
3. **Crowd Reports**: Attendees tap "All Clear / Queue Slow / Packed" to report conditions — this real data feeds back into the operator dashboard.
4. **Hybrid Model**: Real attendee check-ins are blended with the simulation engine for more accurate crowd intelligence.

### Key Differentiators

- **Actual AI intelligence** — Gemini-powered natural language assistant with separate operator and attendee personas, not just if/else rules
- **Predictive analytics** — Exponential Moving Average (EMA) + linear regression for 15-minute crowd forecasting with confidence scoring
- **Multi-language accessibility** — 15 languages including Hindi, Tamil, Telugu, Bengali via Google Translation API
- **Audio support** — Google Cloud Text-to-Speech for emergency announcements and visually impaired operators
- **Attendee crowd pulse** — Real-time sentiment aggregation from anonymous attendee reports feeds directly into the operator AI context

---

## ⚙️ How The Solution Works

### Architecture

```
┌─────────────────────────────────────────────────────┐
│              OPERATOR DASHBOARD (SPA)                │
│  KPIs │ Google Maps │ AI Chat │ Analytics │ Alerts  │
└──────────────────────┬──────────────────────────────┘
                       │ WebSocket (Real-time)
                       │ REST API (On-demand)
┌──────────────────────▼──────────────────────────────┐
│             BACKEND (Node.js / Express)              │
│  Crowd Engine │ Audience │ Prediction │ Google APIs  │
└──────────────────────▲──────────────────────────────┘
                       │ REST API + WebSocket
┌──────────────────────┴──────────────────────────────┐
│              ATTENDEE PORTAL (Mobile PWA)            │
│  Wait Times │ AI Concierge │ Reports │ Emergencies   │
└─────────────────────────────────────────────────────┘
```

### Tech Stack

| Component | Technology |
|-----------|-----------|
| Backend | Node.js 18+ + Express 4 |
| Frontend | Vanilla HTML5, CSS3, JavaScript ES2022 (IIFE modules) |
| Real-time | WebSocket (`ws` library) with heartbeat & exponential backoff reconnection |
| AI | Google Gemini API (`gemini-2.0-flash`) |
| Maps | Google Maps JavaScript API + Heatmap Layer |
| Translation | Google Cloud Translation API |
| Audio | Google Cloud Text-to-Speech API |
| Charts | Google Charts API |
| Auth | Session-based (Google OAuth 2.0 ready) |
| Security | Helmet.js, express-validator, tiered rate limiting, CORS, CSP |
| Testing | Jest 29 + Supertest |
| Containerisation | Docker (multi-stage, non-root) |

---

## 🔗 Google Services Integration

| # | Service | Purpose | Integration Depth |
|---|---------|---------|-------------------|
| 1 | **Google Gemini API** (`gemini-2.0-flash`) | Two AI personas: operator crowd-management assistant and attendee concierge. Both receive live venue state as grounding context. | Deep — context-aware prompts with real-time zone data, alerts, and crowd pulse; TTL response caching to minimise API calls |
| 2 | **Google Maps Platform** | Interactive venue map with custom dark-theme styling and live crowd heatmap overlay. API key delivered securely via API endpoint, never embedded in HTML. | Deep — Maps JS API + Visualization (Heatmap Layer), dynamic key delivery, custom zone circles with occupancy-based colouring |
| 3 | **Google Cloud Translation API** | Multi-language UI support (15 languages) for international attendees and operators | Moderate — batch translation with 30-minute TTL response caching |
| 4 | **Google Cloud Text-to-Speech API** | Audio announcements for accessibility and emergency alerts in multiple languages. BCP-47 language code mapping included. | Moderate — multi-language audio generation, browser TTS fallback when API unavailable |
| 5 | **Google Charts API** | Real-time analytics dashboard with occupancy trend and risk zone area charts | Moderate — auto-updating area charts with dark theme styling, CSS bar-chart fallback |
| 6 | **Google OAuth 2.0** | Operator authentication with role-based access control (`admin`, `operator`, `viewer`) | Foundation — session middleware ready for OAuth token swap-in |

---

## 🔒 Security Measures

- **Helmet.js** — Sets 15+ HTTP security headers (CSP, HSTS, X-Frame-Options, etc.)
- **Content Security Policy** — Whitelisted sources for scripts, styles, fonts, images, and API connections
- **Input validation** — All API endpoints use `express-validator` with strict typed rules; validation failures return structured 400 errors with field-level detail
- **XSS sanitisation** — Recursive HTML entity encoding on all user-supplied request body values via custom middleware
- **Three-tier rate limiting** — Standard (100 req/15 min), AI (20 req/15 min), Translation (50 req/15 min)
- **CORS configuration** — Restrictive origin allowlist in production via `ALLOWED_ORIGINS` env var
- **Environment variables** — All secrets stored in `.env`, never hardcoded; each Google service gets a dedicated least-privilege key
- **Request size limit** — 10 KB max payload enforced at middleware level to prevent memory exhaustion
- **Secure Maps key delivery** — API key served via `/api/venue/map-config`, never present in public HTML
- **Non-root Docker** — Container runs as unprivileged `venueiq` user (UID 1001)
- **Session expiry** — Bearer tokens expire after 24 hours; stale attendee sessions cleaned up every 60 seconds

---

## ♿ Accessibility Features (WCAG 2.1 AA)

- **Skip navigation** link for keyboard users
- **ARIA labels** on all interactive elements
- **Live regions** (`aria-live="polite"` and `aria-live="assertive"`) for dynamic content updates and emergency alerts
- **Semantic HTML5** landmarks (`<header role="banner">`, `<main>`, `<nav role="navigation">`, `<aside role="complementary">`)
- **Keyboard navigation** with visible `focus-visible` indicators and `.keyboard-nav` class detection
- **High contrast mode** toggle (persisted in `localStorage`, applied via `data-high-contrast` attribute)
- **Large text mode** toggle for readability
- **Color-blind accessible** patterns — risk levels communicated through text labels, not only colour
- **Screen reader** structured announcements via `role="status"` live region
- **Google Text-to-Speech** integration for audio descriptions of AI responses
- **Multi-language support** via Google Translation API (15 languages including Hindi, Tamil, Telugu, Bengali, Marathi)
- **Reduced motion** support via `prefers-reduced-motion` media query
- **48 px minimum touch targets** on all mobile interactive elements in the attendee portal
- **Print styles** for physical copies of dashboards

---

## 🧪 Testing Strategy

```
tests/
├── unit/                          # 246 tests across 14 suites
│   ├── audience.test.js           # 29 tests
│   ├── auth.test.js               # 16 tests
│   ├── cache.test.js              # 16 tests
│   ├── constants.test.js          # 19 tests
│   ├── crowd-engine.test.js       # 21 tests
│   ├── errors.test.js             # 17 tests
│   ├── gemini.test.js             # 17 tests
│   ├── helpers.test.js            # 29 tests
│   ├── logger.test.js             #  8 tests
│   ├── maps.test.js               # 19 tests
│   ├── prediction.test.js         # 23 tests
│   ├── security.test.js           # 13 tests
│   ├── translate.test.js          # 14 tests
│   └── tts.test.js                # 15 tests
├── integration/
│   └── api.test.js                # 31 tests — full HTTP flow for every REST endpoint
└── accessibility/
    └── a11y.test.js               # 38 tests — WCAG 2.1 AA for dashboard + attendee HTML
```

**325 tests** across 16 test suites:

| Suite | Tests | What it validates |
|-------|:-----:|--------------------|
| `audience.test.js` | **29** | `checkIn` (8 — valid, short id, null, zone 0, zone 21, non-integer, zone update, no duplicate), `checkOut` (3), `getZoneAttendeeCount` (2), `submitReport` (6 — valid, bad condition, zone < 1, throttle, cross-zone, all valid conditions), `getRecentReports` (2), `getCrowdPulse` (2), `cleanupStale` (1), `getWaitTimes` (2), `getBestOption` (3) |
| `auth.test.js` | **16** | `createSession` (5 — token type, stored, user data, 24h expiry, uniqueness), `requireAuth` (5 — no header, non-bearer, invalid token, valid token sets req.user, expired session removed), `requireRole` (3), `optionalAuth` (3) |
| `cache.test.js` | **16** | set/get (5 — store, missing, overwrite, objects, falsy values), TTL expiry (2), maxSize eviction (1), `has` (2), `delete` (1), `clear` (1), `size` (1), pre-configured cache instances (3) |
| `constants.test.js` | **19** | All 12 constant groups — correct values, deep-frozen, array–enum parity for `VALID_CONDITIONS`, `VALID_ZONE_CATEGORIES`, `VALID_ROLES`, `VALID_ACTIONS` |
| `crowd-engine.test.js` | **21** | `initializeZones` (5), `simulateTick` (3), `getZoneById` (2), `applyAction` (5 — redirect reduces count, restrict cuts inflow to ≤30%, deploy_staff raises outflow, invalid action null, invalid zone null), `riskSeverity` (2), `generateAlertMessage` (2), `getAlertHistory` (2) |
| `errors.test.js` | **17** | `AppError` base (5 — defaults, custom codes, toJSON dev, toJSON prod hides context, stack trace), `ValidationError` (2), `AuthenticationError` (2), `AuthorizationError` (2), `NotFoundError` (2), `RateLimitError` (1), `ExternalServiceError` (1), hierarchy (2 — all extend AppError + Error, names match class) |
| `gemini.test.js` | **17** | System prompts (3 — operator persona, attendee persona, non-empty), `formatContext` (5 — summary, zones, alerts, empty, crowd pulse), operator fallback (5 — congestion, emergency, wait times, unknown, no critical zones), attendee fallback (4 — food, restroom, exit, unknown) |
| `helpers.test.js` | **29** | `clamp` (5), `calculateOccupancy` (6 — ratio, zero capacity, negative capacity, over-capacity cap, negative count, empty venue), `classifyRisk` (6 — all 4 levels + boundaries), `formatTime` (2), `randomInt` (3), `deepFreeze` (1), `generateId` (3), `debounce` (3 — delay, timer reset, argument pass-through) |
| `logger.test.js` | **8** | All 4 level methods exist, info/warn/error log to console, INFO/WARN/ERROR appear in output, metadata included, no-throw on no-meta and empty string |
| `maps.test.js` | **19** | `getVenueMapConfig` (3 — structure, valid coords, zones have id/name/center/radius), `getZoneRadius` (3 — scales with capacity, positive, integer), `getMapStyles` (2), `generateHeatmapData` (4 — generates points, lat/lng/weight shape, higher occupancy = more points, unknown zone = 0 points), `getZonesByCategory` (4), `getWayfindingData` (3) |
| `prediction.test.js` | **23** | `exponentialMovingAverage` (5 — single value, empty, constant, increasing, custom smoothing), `detectTrend` (4 — rising, falling, stable, insufficient data), `calculateConfidence` (4 — constant high, variable low, insufficient → 0.5, bounded 0.3–0.95), `predictZoneDensity` (4 — required fields, ≤ maxCapacity, ≥ 0, valid risk level), `predictAllZones` (1), `getEarlyWarnings` (1), `getBestTimeToVisit` (4 — quiet → now, rising busy → wait, falling → now, always has advice/reason/urgency) |
| `security.test.js` | **13** | `escapeHtml` (7 — script tags, ampersands, double/single quotes, slashes, empty string, no-op on clean string, multiple chars), `sanitizeObject` (6 — strings sanitised, non-strings preserved, nested recursion, array items, empty object, deep nesting) |
| `translate.test.js` | **14** | `getSupportedLanguages` (4 — non-empty, common languages, returns copy, Indian languages), `SUPPORTED_LANGUAGES` (3 — ≥10 entries, lowercase 2-char keys, non-empty name strings), `translate` (4 — same-language skip, unsupported code, default source, valid structure always returned), `translateBatch` (3) |
| `tts.test.js` | **15** | `getTtsLanguageCode` (5 — en→en-US, hi→hi-IN, es→es-ES, unknown→en-US, full map), `TTS_LANGUAGE_MAP` (3 — ≥5 entries, BCP-47 values, 2-char keys), `generateAnnouncement` (4 — graceful fallback, custom language, default en-US, text always returned), `generateEmergencyAnnouncement` (3) |
| `api.test.js` | **31** | `GET /zones` (3), `GET /zone` (2), `GET /alerts` (2), `GET /predictions` (2), `POST /action` (3), `GET /map-config` (1), `GET /languages` (1), `POST /login` (3), `POST /checkin` (4), `POST /report` (3), `GET /waits` (1), `GET /best-option` (3), `GET /zone-info` (2), `GET /pulse` (1) |
| `a11y.test.js` | **38** | Semantic HTML (6 — headings, landmarks, lang, viewport, title, meta description), ARIA (6 — skip link, aria-labels, aria-live regions, sr-only, role=log, role=status), Forms (2), CSS a11y (6 — high contrast, reduced motion, color-blind, large text, print, sr-only class), Keyboard (2 — focus-visible, button focus styles), Color contrast (1), Interactive elements (2 — all buttons named, unique IDs), Attendee portal (13 — lang, title, viewport, meta, aria-live assertive/polite, role=banner/main/alert, report button labels, concierge label, sr-only, 48px touch targets) |

Run all tests:
```bash
npm test
```

Run specific suites:
```bash
npm run test:unit
npm run test:integration
npm run test:a11y
```

Coverage thresholds enforced: **75% lines**, **65% branches**, **75% functions**.

---

## 📱 Attendee Portal

The attendee portal is a mobile-first PWA at `/attendee` (or `/attendee?zone=3&lang=hi` via QR code):

| Feature | How it works |
|---------|-------------|
| **Live Wait Times** | All 8 zones ranked by wait time, updated via WebSocket every ~3 s |
| **AI Concierge** | Gemini-powered chat with attendee persona — "Where's the shortest food queue?" |
| **Crowd Reports** | One-tap "All Clear / Queue Slow / Packed" — throttled to 1 report per zone per 60 s to prevent spam |
| **Smart Suggestion** | Hero card recommending the least congested food, restroom, or exit zone |
| **Emergency Alerts** | Full-screen banner with browser TTS auto-play via `aria-live="assertive"` |
| **Zone Picker** | If no QR code, attendees manually select their location from a live-populated list |
| **Multi-language** | Language selector translates UI via Google Translation API (15 languages) |
| **Anonymous** | Sessions identified by browser-generated UUID — no login, no PII collected |

### Audience API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| `POST` | `/api/audience/checkin` | Register or update zone location |
| `POST` | `/api/audience/checkout` | Remove session (`navigator.sendBeacon` on page close) |
| `POST` | `/api/audience/report` | Submit crowd condition report (throttled) |
| `GET` | `/api/audience/waits` | Live wait times for all zones with crowd pulse overlay |
| `GET` | `/api/audience/best-option?type=food` | Least congested zone by category |
| `GET` | `/api/audience/zone-info?zoneId=3` | Zone details with 15-minute prediction and recent report count |
| `GET` | `/api/audience/pulse` | Aggregated crowd sentiment from attendee reports |

---

## 🚀 Getting Started

### Prerequisites
- Node.js 18+
- Google Cloud API keys (see `.env.example`)

### Installation

```bash
# Clone the repository
git clone https://github.com/YOUR_USERNAME/VenueIQ.git
cd VenueIQ

# Install dependencies
npm install

# Configure environment variables
cp .env.example .env
# Edit .env with your API keys

# Start development server (with hot-reload)
npm run dev

# Open http://localhost:3000
# Attendee portal: http://localhost:3000/attendee
```

### Docker Deployment

```bash
# Build the image
docker build -t venueiq .

# Run the container
docker run -p 3000:3000 --env-file .env venueiq
```

### Deploy to Google Cloud Run

```bash
gcloud run deploy venueiq \
  --source . \
  --port 3000 \
  --allow-unauthenticated \
  --set-env-vars "NODE_ENV=production"
```

---

## 📝 Assumptions

1. **Simulated sensor data** — Real-world deployment would integrate with IoT sensors, cameras, or turnstile databases. The simulation uses randomised data within realistic bounds per zone.
2. **Simplified crowd physics** — Pedestrian flow dynamics, psychological factors, and spatial constraints are abstracted for demonstration purposes.
3. **Instant action impact** — The "After" effect of management actions is shown immediately, whereas real-world crowd redirection has latency (walk times, communication delays).
4. **Stadium venue** — The demo uses a stadium layout with 8 zones (2 entrances, 2 food courts, 1 arena floor, 1 VIP lounge, 1 restroom block, 1 emergency exit). The system is designed to be venue-agnostic.
5. **Graceful degradation** — All four Google API integrations degrade gracefully: CSS fallback map, rule-based AI responses, original text returned on translation failure, browser TTS when Cloud TTS is unavailable.

---

## 📁 Project Structure

```
VenueIQ/
├── src/
│   ├── server.js                         # Express app + WebSocket server + simulation loop
│   ├── config/
│   │   ├── index.js                      # Centralised env config (no direct process.env elsewhere)
│   │   └── google-services.js            # Lazy-initialised Google API clients
│   ├── controllers/
│   │   ├── ai.controller.js              # POST /api/ai/chat, /tts, /emergency-announce
│   │   ├── audience.controller.js        # POST/GET /api/audience/*
│   │   ├── auth.controller.js            # POST /api/auth/login, /logout, GET /me
│   │   ├── crowd.controller.js           # GET/POST /api/crowd/*
│   │   └── venue.controller.js           # GET/POST /api/venue/*
│   ├── services/
│   │   ├── audience.service.js           # Session tracking, reports, crowd pulse, wait times
│   │   ├── crowd-engine.service.js       # Simulation, risk classification, actions, alerts
│   │   ├── gemini.service.js             # Gemini chat, context formatting, fallback responses
│   │   ├── maps.service.js               # Map config, heatmap data, zone filtering, wayfinding
│   │   ├── prediction.service.js         # EMA, trend detection, density prediction, early warnings
│   │   ├── translate.service.js          # Translation with caching, 15-language support
│   │   └── tts.service.js                # Text-to-speech, BCP-47 language mapping
│   ├── middleware/
│   │   ├── auth.middleware.js            # createSession, requireAuth, requireRole, optionalAuth
│   │   ├── rate-limiter.middleware.js    # Three-tier rate limiting (standard / AI / translation)
│   │   ├── security.middleware.js        # Helmet CSP, XSS sanitisation, request size limit
│   │   └── validation.middleware.js      # express-validator rules for all endpoints
│   └── utils/
│       ├── cache.js                      # TTLCache — translation (30 min), AI (2 min), venue (10 s)
│       ├── constants.js                  # Deep-frozen enums and limit constants
│       ├── errors.js                     # AppError hierarchy — 6 typed error subclasses
│       ├── helpers.js                    # Pure utility functions (clamp, occupancy, risk, etc.)
│       └── logger.js                     # Structured logger — JSON in prod, emoji in dev
├── public/
│   ├── index.html                        # Operator dashboard (semantic HTML5)
│   ├── attendee.html                     # Mobile attendee portal
│   ├── css/
│   │   ├── design-system.css             # CSS custom properties, reset, typography
│   │   ├── components.css                # Buttons, cards, badges, toasts, spinners
│   │   ├── dashboard.css                 # Operator dashboard layout and zone cards
│   │   ├── attendee.css                  # Mobile-first attendee portal styles
│   │   └── accessibility.css            # High contrast, large text, colour-blind, print
│   └── js/
│       ├── app.js                        # Main entry — WebSocket, language change, action dispatch
│       ├── ai-chat.js                    # Gemini chat UI + TTS playback
│       ├── charts.js                     # Google Charts integration with dark-theme fallback
│       ├── crowd-viz.js                  # Zone cards, KPI stats, alerts, predictions rendering
│       ├── map-controller.js             # Google Maps init, heatmap, zone circles, fallback
│       ├── accessibility.js             # Theme toggle, high contrast, large text, announcer
│       └── attendee.js                   # Attendee portal — check-in, reports, concierge, WS
├── tests/
│   ├── unit/                             # 246 tests across 14 suites
│   ├── integration/                      # 31 tests — api.test.js
│   └── accessibility/                    # 38 tests — a11y.test.js
├── .env.example                          # Environment variable template
├── eslint.config.js                      # ESLint 9+ flat config (backend + frontend + tests)
├── jest.config.cjs                       # Jest config with ESM support and coverage thresholds
├── Dockerfile                            # Multi-stage production container (non-root, health check)
└── package.json                          # Scripts, dependencies, ESM module type
```

---

## 📜 License

MIT License — Built with ❤️ using Google Antigravity
