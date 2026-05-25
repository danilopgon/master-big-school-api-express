import type { Request, Response } from 'express';
import { NotFoundError, ConflictError } from '../../application/invoices.service';
import type { InvoicesService } from '../../application/invoices.service';

export function createInvoicesController(service: InvoicesService) {
  return {
    async list(req: Request, res: Response): Promise<void> {
      const page = parseInt(req.query.page as string, 10) || 1;
      const limit = parseInt(req.query.limit as string, 10) || 20;
      const filters = {
        status: req.query.status as string | undefined,
        clientCif: req.query.clientCif as string | undefined,
      };
      res.status(200).json(await service.listInvoices(filters, page, limit));
    },

    async create(req: Request, res: Response): Promise<void> {
      const { clientCif, clientName, clientFiscalAddress, baseAmount, vatAmount } =
        req.body as Record<string, unknown>;

      const details: string[] = [];

      if (!clientCif) details.push('clientCif is required');
      if (!clientName) details.push('clientName is required');
      if (!clientFiscalAddress) details.push('clientFiscalAddress is required');
      if (baseAmount === undefined || baseAmount === null) details.push('baseAmount is required');
      if (vatAmount === undefined || vatAmount === null) details.push('vatAmount is required');
      if (typeof baseAmount === 'number' && baseAmount <= 0)
        details.push('baseAmount must be a positive number');

      if (details.length > 0) {
        res.status(400).json({ message: 'Validation error', details });
        return;
      }

      const invoice = await service.createInvoice({
        clientCif: clientCif as string,
        clientName: clientName as string,
        clientFiscalAddress: clientFiscalAddress as string,
        baseAmount: baseAmount as number,
        vatAmount: vatAmount as number,
      });

      res.status(201).json(invoice);
    },

    async getById(req: Request, res: Response): Promise<void> {
      try {
        res.status(200).json(await service.getInvoice(req.params.id));
      } catch (err) {
        if (err instanceof NotFoundError) {
          res.status(404).json({ message: err.message });
        } else {
          throw err;
        }
      }
    },

    async remove(req: Request, res: Response): Promise<void> {
      try {
        await service.deleteInvoice(req.params.id);
        res.status(204).send();
      } catch (err) {
        if (err instanceof NotFoundError) {
          res.status(404).json({ message: err.message });
        } else if (err instanceof ConflictError) {
          res.status(409).json({ message: err.message });
        } else {
          throw err;
        }
      }
    },

    async finalize(req: Request, res: Response): Promise<void> {
      try {
        res.status(200).json(await service.finalizeInvoice(req.params.id));
      } catch (err) {
        if (err instanceof NotFoundError) {
          res.status(404).json({ message: err.message });
        } else if (err instanceof ConflictError) {
          res.status(409).json({ message: err.message });
        } else {
          throw err;
        }
      }
    },
  };
}
