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
    createInvoice(input: CreateInvoiceInput): Invoice {
      const invoice = buildDraftInvoice(input);
      repo.add(invoice);
      return invoice;
    },

    getInvoice(id: string): Invoice {
      const invoice = repo.getById(id);
      if (!invoice) throw new NotFoundError(`Invoice not found`);
      return invoice;
    },

    deleteInvoice(id: string): void {
      const invoice = repo.getById(id);
      if (!invoice) throw new NotFoundError(`Invoice not found`);
      if (invoice.status === 'final') throw new ConflictError('Cannot delete a finalized invoice');
      repo.removeById(id);
    },

    finalizeInvoice(id: string): Invoice {
      const invoice = repo.getById(id);
      if (!invoice) throw new NotFoundError(`Invoice not found`);
      if (invoice.status === 'final') throw new ConflictError('Invoice is already finalized');
      // Sequence derived from count of already-finalized invoices + 1.
      // Safe because finalized invoices cannot be deleted (enforced at HTTP layer).
      const sequence = repo.countFinal() + 1;
      const finalized = domainFinalizeInvoice(invoice, sequence);
      repo.update(finalized);
      return finalized;
    },

    listInvoices(
      filters: { status?: string; clientCif?: string },
      page: number,
      limit: number,
    ): {
      data: Invoice[];
      pagination: { page: number; limit: number; total: number; totalPages: number };
    } {
      const filtered = repo.getFiltered(filters);
      const total = filtered.length;
      const totalPages = Math.ceil(total / limit);
      const data = filtered.slice((page - 1) * limit, page * limit);
      return { data, pagination: { page, limit, total, totalPages } };
    },
  };
}

export type InvoicesService = ReturnType<typeof createInvoicesService>;
