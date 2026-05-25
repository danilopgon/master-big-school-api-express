import type { Invoice } from '../domain/invoice';

export interface InvoiceRepository {
  add(invoice: Invoice): void;
  getById(id: string): Invoice | undefined;
  removeById(id: string): void;
  update(invoice: Invoice): void;
  countFinal(): number;
  getFiltered(filters: { status?: string; clientCif?: string }): Invoice[];
}
