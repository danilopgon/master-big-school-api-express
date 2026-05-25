import { Router } from 'express';
import type { InvoicesService } from '../../application/invoices.service';
import { createInvoicesController } from './invoices.controller';

export function createInvoicesRouter(service: InvoicesService): Router {
  const router = Router();
  const ctrl = createInvoicesController(service);

  router.get('/', (req, res) => ctrl.list(req, res));
  router.post('/', (req, res) => ctrl.create(req, res));
  router.get('/:id', (req, res) => ctrl.getById(req, res));
  router.delete('/:id', (req, res) => ctrl.remove(req, res));
  router.patch('/:id/finalize', (req, res) => ctrl.finalize(req, res));

  return router;
}
