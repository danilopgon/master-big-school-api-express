import pino from 'pino';

export const logger = pino({
  name: 'big-school-api',
  level: process.env.NODE_ENV === 'test' ? 'silent' : 'info',
});
