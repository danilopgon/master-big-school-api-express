import 'dotenv/config';
import { afterAll } from 'vitest';
import { closeDb } from '../lib/db';

afterAll(async () => {
  await closeDb();
});
