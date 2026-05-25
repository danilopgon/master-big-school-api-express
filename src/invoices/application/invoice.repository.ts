import type { Invoice } from '../domain/invoice';

export interface InvoiceRepository {
  add(invoice: Invoice): Promise<void>;
  getById(id: string): Promise<Invoice | undefined>;
  removeById(id: string): Promise<void>;
  update(invoice: Invoice): Promise<void>;
  countFinal(): Promise<number>;
  getFiltered(filters: { status?: string; clientCif?: string }): Promise<Invoice[]>;
}
