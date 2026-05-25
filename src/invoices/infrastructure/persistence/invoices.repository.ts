import type { Invoice } from '../../domain/invoice';
import type { InvoiceRepository } from '../../application/invoice.repository';

const invoices: Invoice[] = [];

export const inMemoryInvoiceRepository: InvoiceRepository = {
  add(invoice) {
    invoices.push(invoice);
  },

  getById(id) {
    return invoices.find((inv) => inv.id === id);
  },

  removeById(id) {
    const idx = invoices.findIndex((inv) => inv.id === id);
    invoices.splice(idx, 1);
  },

  update(updated) {
    const idx = invoices.findIndex((inv) => inv.id === updated.id);
    if (idx !== -1) invoices[idx] = updated;
  },

  countFinal() {
    return invoices.filter((inv) => inv.status === 'final').length;
  },

  getFiltered(filters) {
    return invoices.filter((inv) => {
      if (filters.status && inv.status !== filters.status) return false;
      if (filters.clientCif && inv.clientCif !== filters.clientCif) return false;
      return true;
    });
  },
};

export function clearInvoices(): void {
  invoices.length = 0;
}
