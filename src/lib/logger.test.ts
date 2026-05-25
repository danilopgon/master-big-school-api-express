import { describe, it, expect } from 'vitest';
import { logger } from './logger';

describe('logger', () => {
  it('exposes standard log methods', () => {
    expect(typeof logger.info).toBe('function');
    expect(typeof logger.error).toBe('function');
    expect(typeof logger.warn).toBe('function');
    expect(typeof logger.debug).toBe('function');
  });

  it('uses silent level in test environment to suppress output', () => {
    expect(logger.level).toBe('silent');
  });
});
