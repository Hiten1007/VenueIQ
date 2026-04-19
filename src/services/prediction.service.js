/**
 * VenueIQ — Prediction Service
 * ===============================
 * Predicts future crowd density using exponential moving average
 * and trend analysis on historical inflow data.
 *
 * @module services/prediction
 */

import { clamp, calculateOccupancy, classifyRisk } from '../utils/helpers.js';
import config from '../config/index.js';
import { TrendDirection, RiskLevel } from '../utils/constants.js';

/**
 * Calculates the Exponential Moving Average (EMA) of a data series.
 * EMA gives more weight to recent data points.
 * @param {number[]} data - Historical data series
 * @param {number} [smoothing=0.3] - Smoothing factor (0–1)
 * @returns {number} The EMA value
 */
export function exponentialMovingAverage(data, smoothing = 0.3) {
  if (!data || data.length === 0) return 0;
  if (data.length === 1) return data[0];

  let ema = data[0];
  for (let i = 1; i < data.length; i++) {
    ema = smoothing * data[i] + (1 - smoothing) * ema;
  }
  return ema;
}

/**
 * Detects the trend direction in a data series.
 * Uses linear regression slope.
 * @param {number[]} data - Historical data
 * @returns {'RISING'|'STABLE'|'FALLING'} Trend direction
 */
export function detectTrend(data) {
  if (!data || data.length < 3) return TrendDirection.STABLE;

  const n = data.length;
  let sumX = 0, sumY = 0, sumXY = 0, sumXX = 0;

  for (let i = 0; i < n; i++) {
    sumX += i;
    sumY += data[i];
    sumXY += i * data[i];
    sumXX += i * i;
  }

  const slope = (n * sumXY - sumX * sumY) / (n * sumXX - sumX * sumX);

  if (slope > 1.5) return TrendDirection.RISING;
  if (slope < -1.5) return TrendDirection.FALLING;
  return TrendDirection.STABLE;
}

/**
 * Predicts the crowd count for a zone N minutes into the future.
 * Uses EMA-predicted inflow/outflow and current occupancy.
 * @param {Object} zone - Current zone state
 * @param {number} [minutesAhead=15] - Prediction horizon
 * @returns {Object} Prediction result
 */
export function predictZoneDensity(zone, minutesAhead = 15) {
  const predictedInflow = exponentialMovingAverage(zone.inflowHistory);
  const netFlowPerMinute = predictedInflow - zone.outflow;
  const predictedCount = clamp(
    zone.currentCount + netFlowPerMinute * minutesAhead,
    0,
    zone.maxCapacity
  );
  const predictedOccupancy = calculateOccupancy(predictedCount, zone.maxCapacity);
  const predictedRisk = classifyRisk(predictedOccupancy, config.venue.alertThresholds);
  const trend = detectTrend(zone.inflowHistory);

  return {
    zoneId: zone.id,
    zoneName: zone.name,
    currentOccupancy: zone.occupancy,
    predictedOccupancy,
    predictedCount: Math.round(predictedCount),
    predictedRisk,
    trend,
    minutesAhead,
    confidence: calculateConfidence(zone.inflowHistory),
    timestamp: Date.now()
  };
}

/**
 * Predicts density for all venue zones.
 * @param {Object[]} zones - Array of current zone states
 * @param {number} [minutesAhead=15] - Prediction horizon
 * @returns {Object[]} Predictions for all zones
 */
export function predictAllZones(zones, minutesAhead = 15) {
  return zones.map((zone) => predictZoneDensity(zone, minutesAhead));
}

/**
 * Calculates prediction confidence based on data variance.
 * Lower variance = higher confidence.
 * @param {number[]} data - Historical data
 * @returns {number} Confidence score (0–1)
 */
export function calculateConfidence(data) {
  if (!data || data.length < 3) return 0.5;

  const mean = data.reduce((a, b) => a + b, 0) / data.length;
  const variance =
    data.reduce((sum, val) => sum + Math.pow(val - mean, 2), 0) / data.length;
  const stdDev = Math.sqrt(variance);
  const cv = mean > 0 ? stdDev / mean : 1;

  // Map coefficient of variation to confidence
  // Low CV (< 0.2) → high confidence (0.9)
  // High CV (> 0.8) → low confidence (0.3)
  return clamp(1 - cv, 0.3, 0.95);
}

/**
 * Identifies zones that are predicted to become critical.
 * Returns early-warning alerts.
 * @param {Object[]} zones - Current zone states
 * @returns {Object[]} Warning predictions
 */
export function getEarlyWarnings(zones) {
  const predictions = predictAllZones(zones);
  return predictions.filter(
    (p) =>
      p.predictedRisk === RiskLevel.CRITICAL ||
      (p.predictedRisk === RiskLevel.HIGH && p.trend === TrendDirection.RISING)
  );
}

/**
 * Advises an attendee on the best time to visit a zone.
 * Based on current occupancy, predicted trend, and wait time.
 * @param {Object} zone - Current zone state
 * @returns {Object} Advice for the attendee
 */
export function getBestTimeToVisit(zone) {
  const trend = detectTrend(zone.inflowHistory);

  if (zone.occupancy < 0.4) {
    return { advice: 'Go now', reason: 'This area is quiet right now.', urgency: 'low' };
  }

  if (trend === TrendDirection.FALLING) {
    return { advice: 'Go now', reason: 'Crowd is thinning out.', urgency: 'low' };
  }

  if (trend === TrendDirection.RISING && zone.occupancy < 0.7) {
    return { advice: 'Go now', reason: 'Getting busier — go before it fills up.', urgency: 'medium' };
  }

  if (zone.occupancy >= 0.7 && trend === TrendDirection.RISING) {
    return { advice: 'Wait 10 min', reason: 'Very busy and still filling. Wait for it to peak and drop.', urgency: 'high' };
  }

  if (zone.occupancy >= 0.7 && trend === TrendDirection.STABLE) {
    return { advice: 'Wait 5 min', reason: 'Busy but stable. A short wait should help.', urgency: 'medium' };
  }

  return { advice: 'Go now', reason: 'Conditions are reasonable.', urgency: 'low' };
}
