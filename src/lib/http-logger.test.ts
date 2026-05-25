import { describe, it, expect } from 'vitest';
import { Writable } from 'node:stream';
import pino from 'pino';
import request from 'supertest';
import express from 'express';
import { createHttpLogger } from './http-logger';

describe('createHttpLogger', () => {
  it('logs one entry per request with method, url, and status code', async () => {
    const entries: object[] = [];
    const dest = new Writable({
      write(chunk: Buffer, _enc: BufferEncoding, cb: () => void) {
        entries.push(JSON.parse(chunk.toString()) as object);
        cb();
      },
    });
    const testLogger = pino({ level: 'info' }, dest);

    const app = express();
    app.use(createHttpLogger(testLogger));
    app.get('/ping', (_req, res) => res.sendStatus(200));

    await request(app).get('/ping');

    expect(entries).toHaveLength(1);
    expect(entries[0]).toMatchObject({
      req: { method: 'GET', url: '/ping' },
      res: { statusCode: 200 },
    });
  });
});
