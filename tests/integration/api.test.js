import request from 'supertest';
import express from 'express';
import crowdController from '../../src/controllers/crowd.controller.js';
import venueController from '../../src/controllers/venue.controller.js';
import authController from '../../src/controllers/auth.controller.js';
import audienceController from '../../src/controllers/audience.controller.js';
import { initializeZones } from '../../src/services/crowd-engine.service.js';

// Create test app
const app = express();
app.use(express.json());
app.use('/api/crowd', crowdController);
app.use('/api/venue', venueController);
app.use('/api/auth', authController);
app.use('/api/audience', audienceController);

// Initialize crowd engine for tests
initializeZones();

describe('API Integration Tests', () => {
  describe('GET /api/crowd/zones', () => {
    test('should return all zones with summary', async () => {
      const res = await request(app).get('/api/crowd/zones');
      expect(res.status).toBe(200);
      expect(res.body).toHaveProperty('zones');
      expect(res.body).toHaveProperty('summary');
      expect(res.body).toHaveProperty('timestamp');
      expect(res.body.zones).toHaveLength(8);
    });

    test('summary should have expected fields', async () => {
      const res = await request(app).get('/api/crowd/zones');
      const { summary } = res.body;
      expect(summary).toHaveProperty('totalVisitors');
      expect(summary).toHaveProperty('overallOccupancy');
      expect(summary).toHaveProperty('criticalZones');
    });

    test('zones should include category field', async () => {
      const res = await request(app).get('/api/crowd/zones');
      res.body.zones.forEach((zone) => {
        expect(zone).toHaveProperty('category');
        expect(typeof zone.category).toBe('string');
      });
    });
  });

  describe('GET /api/crowd/zone', () => {
    test('should return specific zone with prediction', async () => {
      const res = await request(app).get('/api/crowd/zone?zoneId=1');
      expect(res.status).toBe(200);
      expect(res.body.zone.id).toBe(1);
      expect(res.body).toHaveProperty('prediction');
    });

    test('should return 400 for out-of-range zone ID', async () => {
      const res = await request(app).get('/api/crowd/zone?zoneId=999');
      expect(res.status).toBe(400);
    });
  });

  describe('GET /api/crowd/alerts', () => {
    test('should return alert history', async () => {
      const res = await request(app).get('/api/crowd/alerts');
      expect(res.status).toBe(200);
      expect(res.body).toHaveProperty('alerts');
      expect(Array.isArray(res.body.alerts)).toBe(true);
    });

    test('should respect limit parameter', async () => {
      const res = await request(app).get('/api/crowd/alerts?limit=5');
      expect(res.status).toBe(200);
      expect(res.body.alerts.length).toBeLessThanOrEqual(5);
    });
  });

  describe('GET /api/crowd/predictions', () => {
    test('should return predictions for all zones', async () => {
      const res = await request(app).get('/api/crowd/predictions');
      expect(res.status).toBe(200);
      expect(res.body).toHaveProperty('predictions');
      expect(res.body).toHaveProperty('warnings');
      expect(res.body.predictions).toHaveLength(8);
    });

    test('should accept custom minutes parameter', async () => {
      const res = await request(app).get('/api/crowd/predictions?minutes=30');
      expect(res.status).toBe(200);
      expect(res.body.minutesAhead).toBe(30);
    });
  });

  describe('POST /api/crowd/action', () => {
    test('should apply valid action to zone', async () => {
      const res = await request(app)
        .post('/api/crowd/action')
        .send({ zoneId: 1, action: 'redirect' });
      expect(res.status).toBe(200);
      expect(res.body).toHaveProperty('zone');
      expect(res.body.actionApplied).toBe('redirect');
    });

    test('should reject invalid action', async () => {
      const res = await request(app)
        .post('/api/crowd/action')
        .send({ zoneId: 1, action: 'fly_away' });
      expect(res.status).toBe(400);
    });

    test('should reject missing fields', async () => {
      const res = await request(app)
        .post('/api/crowd/action')
        .send({});
      expect(res.status).toBe(400);
    });
  });

  describe('GET /api/venue/map-config', () => {
    test('should return map configuration', async () => {
      const res = await request(app).get('/api/venue/map-config');
      expect(res.status).toBe(200);
      expect(res.body).toHaveProperty('center');
      expect(res.body).toHaveProperty('zoom');
      expect(res.body).toHaveProperty('zones');
      expect(res.body).toHaveProperty('styles');
    });
  });

  describe('GET /api/venue/languages', () => {
    test('should return supported languages', async () => {
      const res = await request(app).get('/api/venue/languages');
      expect(res.status).toBe(200);
      expect(res.body).toHaveProperty('languages');
      expect(res.body.languages).toHaveProperty('en');
      expect(res.body.languages).toHaveProperty('hi');
    });
  });

  describe('POST /api/auth/login', () => {
    test('should create session for valid credentials', async () => {
      const res = await request(app)
        .post('/api/auth/login')
        .send({ name: 'Test User', role: 'operator' });
      expect(res.status).toBe(200);
      expect(res.body).toHaveProperty('token');
      expect(res.body.user.name).toBe('Test User');
      expect(res.body.user.role).toBe('operator');
    });

    test('should reject missing name', async () => {
      const res = await request(app)
        .post('/api/auth/login')
        .send({ role: 'admin' });
      expect(res.status).toBe(400);
    });

    test('should reject invalid role', async () => {
      const res = await request(app)
        .post('/api/auth/login')
        .send({ name: 'User', role: 'superadmin' });
      expect(res.status).toBe(400);
    });
  });

  // ============================================
  // Audience Endpoints
  // ============================================
  describe('POST /api/audience/checkin', () => {
    test('should accept valid check-in', async () => {
      const res = await request(app)
        .post('/api/audience/checkin')
        .send({ sessionId: 'integration-test-session-abc123', zoneId: 3, language: 'en' });
      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
    });

    test('should reject short session ID', async () => {
      const res = await request(app)
        .post('/api/audience/checkin')
        .send({ sessionId: 'abc', zoneId: 3 });
      expect(res.status).toBe(400);
    });

    test('should reject missing zoneId', async () => {
      const res = await request(app)
        .post('/api/audience/checkin')
        .send({ sessionId: 'valid-long-enough-session-id' });
      expect(res.status).toBe(400);
    });

    test('should reject zoneId out of range', async () => {
      const res = await request(app)
        .post('/api/audience/checkin')
        .send({ sessionId: 'valid-long-enough-session-id', zoneId: 999 });
      expect(res.status).toBe(400);
    });
  });

  describe('POST /api/audience/report', () => {
    test('should accept valid condition report', async () => {
      const res = await request(app)
        .post('/api/audience/report')
        .send({ sessionId: 'integration-report-session-xyz', zoneId: 3, condition: 'all_clear' });
      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
    });

    test('should reject invalid condition enum', async () => {
      const res = await request(app)
        .post('/api/audience/report')
        .send({ sessionId: 'integration-report-session-xyz', zoneId: 3, condition: 'on_fire' });
      expect(res.status).toBe(400);
    });

    test('should reject missing sessionId', async () => {
      const res = await request(app)
        .post('/api/audience/report')
        .send({ zoneId: 3, condition: 'all_clear' });
      expect(res.status).toBe(400);
    });
  });

  describe('GET /api/audience/waits', () => {
    test('should return wait times for all zones', async () => {
      const res = await request(app).get('/api/audience/waits');
      expect(res.status).toBe(200);
      expect(res.body).toHaveProperty('zones');
      expect(res.body).toHaveProperty('totalTracked');
      expect(res.body.zones.length).toBeGreaterThan(0);

      // Each zone should have required attendee-facing fields
      res.body.zones.forEach((z) => {
        expect(z).toHaveProperty('zoneId');
        expect(z).toHaveProperty('zoneName');
        expect(z).toHaveProperty('category');
        expect(z).toHaveProperty('waitMinutes');
        expect(z).toHaveProperty('crowdLevel');
      });
    });
  });

  describe('GET /api/audience/best-option', () => {
    test('should return best food option', async () => {
      const res = await request(app).get('/api/audience/best-option?type=food');
      expect(res.status).toBe(200);
      expect(res.body).toHaveProperty('recommendation');
      expect(res.body.recommendation.category).toBe('food');
    });

    test('should reject invalid type', async () => {
      const res = await request(app).get('/api/audience/best-option?type=parking');
      expect(res.status).toBe(400);
    });

    test('should reject missing type', async () => {
      const res = await request(app).get('/api/audience/best-option');
      expect(res.status).toBe(400);
    });
  });

  describe('GET /api/audience/zone-info', () => {
    test('should return zone details with prediction', async () => {
      const res = await request(app).get('/api/audience/zone-info?zoneId=3');
      expect(res.status).toBe(200);
      expect(res.body.zone.id).toBe(3);
      expect(res.body).toHaveProperty('prediction');
      expect(res.body.prediction).toHaveProperty('trend');
      expect(res.body.prediction).toHaveProperty('confidence');
    });

    test('should reject invalid zoneId', async () => {
      const res = await request(app).get('/api/audience/zone-info?zoneId=999');
      expect(res.status).toBe(400);
    });
  });

  describe('GET /api/audience/pulse', () => {
    test('should return crowd pulse data', async () => {
      const res = await request(app).get('/api/audience/pulse');
      expect(res.status).toBe(200);
      expect(res.body).toHaveProperty('pulse');
      expect(res.body).toHaveProperty('totalTracked');
      expect(typeof res.body.totalTracked).toBe('number');
    });
  });
});

