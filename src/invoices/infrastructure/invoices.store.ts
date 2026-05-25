import type { Invoice } from '../domain/invoice';

export const invoices: Invoice[] = [];

export function addInvoice(invoice: Invoice): void {
  invoices.push(invoice);
}

export function getInvoiceById(id: string): Invoice | undefined {
  return invoices.find((inv) => inv.id === id);
}

export function removeInvoiceById(id: string): void {
  const idx = invoices.findIndex((inv) => inv.id === id);
  invoices.splice(idx, 1);
}

export function updateInvoice(updated: Invoice): void {
  const idx = invoices.findIndex((inv) => inv.id === updated.id);
  if (idx !== -1) invoices[idx] = updated;
}

export function countFinalInvoices(): number {
  return invoices.filter((inv) => inv.status === 'final').length;
}

export function getFilteredInvoices(filters: { status?: string; clientCif?: string }): Invoice[] {
  return invoices.filter((inv) => {
    if (filters.status && inv.status !== filters.status) return false;
    if (filters.clientCif && inv.clientCif !== filters.clientCif) return false;
    return true;
  });
}

export function clearInvoices(): void {
  invoices.length = 0;
}
