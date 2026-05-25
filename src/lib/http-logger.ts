import pinoHttp from 'pino-http';
import type { Logger } from 'pino';
import { logger } from './logger';

export function createHttpLogger(customLogger: Logger = logger) {
  return pinoHttp({ logger: customLogger });
}

export const httpLogger = createHttpLogger();
