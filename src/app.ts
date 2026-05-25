import express from 'express';
import { invoicesRouter } from './invoices/infrastructure/invoices.routes';

export const app = express();
app.disable('x-powered-by');
app.use(express.json());

app.use('/api/v1/invoices', invoicesRouter);
