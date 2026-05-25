import 'dotenv/config';
import express from 'express';
import { logger } from './lib/logger';

const app = express();
app.disable('x-powered-by');
const PORT = 3000;

app.get('/', (_req, res) => {
  res.send('Hello World');
});

app.listen(PORT, () => {
  logger.info(`Server running on http://localhost:${PORT}`);
});
