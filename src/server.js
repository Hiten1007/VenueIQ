/**
 * VenueIQ — Express Application Server
 * =======================================
 * Main entry point for the VenueIQ backend.
 * Sets up Express with security middleware, REST routes,
 * WebSocket for real-time updates, and the simulation loop.
 *
 * @module server
 */

import express from 'express';
import cors from 'cors';
import http from 'http';
import { WebSocketServer } from 'ws';
import path from 'path';
import { fileURLToPath } from 'url';

import config from './config/index.js';
import logger from './utils/logger.js';
import { createSecurityMiddleware } from './middleware/security.middleware.js';
import { standardLimiter } from './middleware/rate-limiter.middleware.js';
import { optionalAuth } from './middleware/auth.middleware.js';
import * as crowdEngine from './services/crowd-engine.service.js';
import * as audienceService from './services/audience.service.js';

// Controllers
import crowdController from './controllers/crowd.controller.js';
import aiController from './controllers/ai.controller.js';
import venueController from './controllers/venue.controller.js';
import authController from './controllers/auth.controller.js';
import audienceController from './controllers/audience.controller.js';
import { WSMessageType, Timing } from './utils/constants.js';

// ESM equivalent of __dirname
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// ============================================
// Express App Setup
// ============================================
const app = express();
const server = http.createServer(app);

// Parsing middleware
app.use(express.json({ limit: '10kb' }));
app.use(express.urlencoded({ extended: false, limit: '10kb' }));

// CORS — restrictive in production
app.use(
  cors({
    origin: config.isProduction
      ? process.env.ALLOWED_ORIGINS?.split(',') || []
      : '*',
    methods: ['GET', 'POST'],
    allowedHeaders: ['Content-Type', 'Authorization'],
    maxAge: 86400
  })
);

// Security middleware (Helmet, XSS sanitization, size limits)
const securityMiddleware = createSecurityMiddleware();
securityMiddleware.forEach((mw) => app.use(mw));

// Global rate limiter
app.use('/api/', standardLimiter);

// Optional auth on all routes (attaches user if token present)
app.use(optionalAuth);

// Static files (frontend)
app.use(express.static(path.join(__dirname, '..', 'public'), {
  maxAge: config.isProduction ? '1d' : 0,
  etag: true
}));

// ============================================
// API Routes
// ============================================
app.use('/api/crowd', crowdController);
app.use('/api/ai', aiController);
app.use('/api/venue', venueController);
app.use('/api/auth', authController);
app.use('/api/audience', audienceController);

/**
 * GET /api/health
 * Health check endpoint for Docker and load balancers.
 */
app.get('/api/health', (req, res) => {
  res.json({
    status: 'healthy',
    uptime: Math.round(process.uptime()),
    timestamp: Date.now(),
    version: '1.0.0',
    services: {
      gemini: !!config.google.geminiApiKey,
      maps: !!config.google.mapsApiKey,
      translate: !!config.google.translateApiKey,
      tts: !!config.google.ttsApiKey
    }
  });
});

// ============================================
// Attendee Portal Route
// ============================================
app.get('/attendee', (req, res) => {
  res.sendFile(path.join(__dirname, '..', 'public', 'attendee.html'));
});

// ============================================
// SPA Fallback — serve index.html for all non-API routes
// ============================================
app.get('*', (req, res) => {
  if (req.path.startsWith('/api/')) {
    return res.status(404).json({ error: 'API endpoint not found' });
  }
  res.sendFile(path.join(__dirname, '..', 'public', 'index.html'));
});

// ============================================
// Global Error Handler
// ============================================
app.use((err, req, res, _next) => {
  logger.error('Unhandled error', {
    error: err.message,
    stack: config.isProduction ? undefined : err.stack,
    path: req.path
  });

  res.status(err.status || 500).json({
    error: config.isProduction ? 'Internal server error' : err.message
  });
});

// ============================================
// WebSocket Server — Real-time crowd updates
// ============================================
const wss = new WebSocketServer({ server, path: '/ws' });

/** Connected WebSocket clients */
const wsClients = new Set();

wss.on('connection', (ws) => {
  wsClients.add(ws);
  logger.info('WebSocket client connected', { totalClients: wsClients.size });

  // Send initial state
  const initialState = {
    type: WSMessageType.INITIAL_STATE,
    data: {
      zones: crowdEngine.getZones(),
      summary: crowdEngine.generateSummary()
    }
  };
  ws.send(JSON.stringify(initialState));

  // Heartbeat
  ws.isAlive = true;
  ws.on('pong', () => { ws.isAlive = true; });

  ws.on('close', () => {
    wsClients.delete(ws);
    logger.info('WebSocket client disconnected', { totalClients: wsClients.size });
  });

  ws.on('error', () => {
    wsClients.delete(ws);
  });
});

// Heartbeat interval to detect stale connections
const heartbeatInterval = setInterval(() => {
  wss.clients.forEach((ws) => {
    if (!ws.isAlive) {
      wsClients.delete(ws);
      return ws.terminate();
    }
    ws.isAlive = false;
    ws.ping();
  });
}, config.ws.heartbeatInterval);

wss.on('close', () => clearInterval(heartbeatInterval));

/**
 * Broadcasts a message to all connected WebSocket clients.
 * @param {Object} message - Message to broadcast
 */
function broadcast(message) {
  const data = JSON.stringify(message);
  wsClients.forEach((ws) => {
    if (ws.readyState === ws.OPEN) {
      ws.send(data);
    }
  });
}

// ============================================
// Crowd Simulation Loop
// ============================================
crowdEngine.initializeZones();
logger.info('Crowd simulation engine started');

/** Simulation tick — updates crowd state and broadcasts to clients */
const simulationInterval = setInterval(() => {
  // Inject real audience data before simulation tick
  const audienceData = audienceService.getZoneAttendeeCount();
  const crowdPulse = audienceService.getCrowdPulse();
  crowdEngine.injectAudienceData(audienceData, crowdPulse);

  const update = crowdEngine.simulateTick();

  broadcast({
    type: WSMessageType.CROWD_UPDATE,
    data: {
      zones: update.zones,
      summary: update.summary,
      alerts: update.alerts,
      totalTrackedAttendees: audienceService.getTotalAttendees(),
      crowdPulse,
      timestamp: Date.now()
    }
  });
}, config.venue.updateIntervalMs);

/** Cleanup stale attendee sessions periodically */
const cleanupInterval = setInterval(() => {
  audienceService.cleanupStale();
}, Timing.CLEANUP_INTERVAL_MS);

/**
 * Broadcasts an emergency alert to all connected clients (operators + attendees).
 * @param {string} message - Emergency message text
 * @param {string} [severity='critical'] - Alert severity
 */
export function broadcastEmergency(message, severity = 'critical') {
  broadcast({
    type: WSMessageType.EMERGENCY_ALERT,
    data: {
      message,
      severity,
      timestamp: Date.now()
    }
  });
  logger.warn('Emergency alert broadcast', { message, severity, clients: wsClients.size });
}

// ============================================
// Graceful Shutdown
// ============================================
function shutdown() {
  logger.info('Shutting down gracefully...');
  clearInterval(simulationInterval);
  clearInterval(heartbeatInterval);
  clearInterval(cleanupInterval);

  wsClients.forEach((ws) => ws.close());

  server.close(() => {
    logger.info('Server closed');
    process.exit(0);
  });

  // Force close after 5 seconds
  setTimeout(() => {
    logger.warn('Forced shutdown after timeout');
    process.exit(1);
  }, 5000);
}

process.on('SIGTERM', shutdown);
process.on('SIGINT', shutdown);

// ============================================
// Start Server
// ============================================
server.listen(config.port, () => {
  logger.info(`🏟️  VenueIQ server running`, {
    port: config.port,
    env: config.nodeEnv,
    url: `http://localhost:${config.port}`
  });
});

export { app, server };
