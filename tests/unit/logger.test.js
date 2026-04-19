/**
 * VenueIQ — Logger Utility Unit Tests
 * =======================================
 * Tests for structured logging with severity levels.
 */

import { jest } from '@jest/globals';
import logger from '../../src/utils/logger.js';

describe('Logger Utility', () => {
  let consoleSpy;

  beforeEach(() => {
    consoleSpy = jest.spyOn(console, 'log').mockImplementation(() => {});
  });

  afterEach(() => {
    consoleSpy.mockRestore();
  });

  test('logger should have debug, info, warn, error methods', () => {
    expect(typeof logger.debug).toBe('function');
    expect(typeof logger.info).toBe('function');
    expect(typeof logger.warn).toBe('function');
    expect(typeof logger.error).toBe('function');
  });

  test('info() should log to console', () => {
    logger.info('Test message');
    expect(consoleSpy).toHaveBeenCalled();
  });

  test('info() should include the message in output', () => {
    logger.info('Server started');
    const call = consoleSpy.mock.calls[0];
    const output = call.join(' ');
    expect(output).toContain('Server started');
    expect(output).toContain('INFO');
  });

  test('warn() should include WARN level', () => {
    logger.warn('Low memory');
    const call = consoleSpy.mock.calls[0];
    const output = call.join(' ');
    expect(output).toContain('WARN');
  });

  test('error() should include ERROR level', () => {
    logger.error('Connection failed');
    const call = consoleSpy.mock.calls[0];
    const output = call.join(' ');
    expect(output).toContain('ERROR');
  });

  test('should include metadata when provided', () => {
    logger.info('User action', { userId: 42, action: 'login' });
    const call = consoleSpy.mock.calls[0];
    const output = JSON.stringify(call);
    expect(output).toContain('42');
  });

  test('should handle calls without metadata', () => {
    expect(() => logger.info('Simple message')).not.toThrow();
  });

  test('should handle empty string messages', () => {
    expect(() => logger.info('')).not.toThrow();
  });
});
