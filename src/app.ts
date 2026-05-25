import express from 'express';
import { httpLogger } from './lib/http-logger';
import { inMemoryInvoiceRepository } from './invoices/infrastructure/persistence/invoices.repository';
import { createInvoicesService } from './invoices/application/invoices.service';
import { createInvoicesRouter } from './invoices/infrastructure/transport/invoices.routes';

export const app = express();
app.disable('x-powered-by');
app.use(httpLogger);
app.use(express.json());

const invoicesService = createInvoicesService(inMemoryInvoiceRepository);
app.use('/api/v1/invoices', createInvoicesRouter(invoicesService));
