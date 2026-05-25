import {
  buildDraftInvoice,
  finalizeInvoice as domainFinalizeInvoice,
  NotFoundError,
  ConflictError,
} from '../domain/invoice';
import type { CreateInvoiceInput, Invoice } from '../domain/invoice';
import {
  addInvoice,
  getInvoiceById,
  removeInvoiceById,
  updateInvoice,
  countFinalInvoices,
  getFilteredInvoices,
} from '../infrastructure/invoices.store';

export { NotFoundError, ConflictError };

export function createInvoice(input: CreateInvoiceInput): Invoice {
  const invoice = buildDraftInvoice(input);
  addInvoice(invoice);
  return invoice;
}

export function getInvoice(id: string): Invoice {
  const invoice = getInvoiceById(id);
  if (!invoice) throw new NotFoundError(`Invoice not found`);
  return invoice;
}

export function deleteInvoice(id: string): void {
  const invoice = getInvoiceById(id);
  if (!invoice) throw new NotFoundError(`Invoice not found`);
  if (invoice.status === 'final') throw new ConflictError('Cannot delete a finalized invoice');
  removeInvoiceById(id);
}

export function finalizeInvoice(id: string): Invoice {
  const invoice = getInvoiceById(id);
  if (!invoice) throw new NotFoundError(`Invoice not found`);
  if (invoice.status === 'final') throw new ConflictError('Invoice is already finalized');
  // Sequence derived from count of already-finalized invoices + 1.
  // Safe because finalized invoices cannot be deleted (enforced at HTTP layer).
  const sequence = countFinalInvoices() + 1;
  const finalized = domainFinalizeInvoice(invoice, sequence);
  updateInvoice(finalized);
  return finalized;
}

export function listInvoices(
  filters: { status?: string; clientCif?: string },
  page: number,
  limit: number,
): {
  data: Invoice[];
  pagination: { page: number; limit: number; total: number; totalPages: number };
} {
  const filtered = getFilteredInvoices(filters);
  const total = filtered.length;
  const totalPages = Math.ceil(total / limit);
  const data = filtered.slice((page - 1) * limit, page * limit);
  return { data, pagination: { page, limit, total, totalPages } };
}
