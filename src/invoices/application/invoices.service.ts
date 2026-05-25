import {
  buildDraftInvoice,
  finalizeInvoice as domainFinalizeInvoice,
  NotFoundError,
  ConflictError,
} from '../domain/invoice';
import type { CreateInvoiceInput, Invoice } from '../domain/invoice';
import type { InvoiceRepository } from './invoice.repository';

export { NotFoundError, ConflictError };

export function createInvoicesService(repo: InvoiceRepository) {
  return {
    async createInvoice(input: CreateInvoiceInput): Promise<Invoice> {
      const invoice = buildDraftInvoice(input);
      await repo.add(invoice);
      return invoice;
    },

    async getInvoice(id: string): Promise<Invoice> {
      const invoice = await repo.getById(id);
      if (!invoice) throw new NotFoundError(`Invoice not found`);
      return invoice;
    },

    async deleteInvoice(id: string): Promise<void> {
      const invoice = await repo.getById(id);
      if (!invoice) throw new NotFoundError(`Invoice not found`);
      if (invoice.status === 'final') throw new ConflictError('Cannot delete a finalized invoice');
      await repo.removeById(id);
    },

    async finalizeInvoice(id: string): Promise<Invoice> {
      const invoice = await repo.getById(id);
      if (!invoice) throw new NotFoundError(`Invoice not found`);
      if (invoice.status === 'final') throw new ConflictError('Invoice is already finalized');
      // Sequence derived from count of already-finalized invoices + 1.
      // Safe because finalized invoices cannot be deleted (enforced at HTTP layer).
      const sequence = (await repo.countFinal()) + 1;
      const finalized = domainFinalizeInvoice(invoice, sequence);
      await repo.update(finalized);
      return finalized;
    },

    async listInvoices(
      filters: { status?: string; clientCif?: string },
      page: number,
      limit: number,
    ): Promise<{
      data: Invoice[];
      pagination: { page: number; limit: number; total: number; totalPages: number };
    }> {
      const filtered = await repo.getFiltered(filters);
      const total = filtered.length;
      const totalPages = Math.ceil(total / limit);
      const data = filtered.slice((page - 1) * limit, page * limit);
      return { data, pagination: { page, limit, total, totalPages } };
    },
  };
}

export type InvoicesService = ReturnType<typeof createInvoicesService>;
