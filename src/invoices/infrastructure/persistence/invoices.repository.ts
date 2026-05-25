import type { Invoice } from '../../domain/invoice';
import type { InvoiceRepository } from '../../application/invoice.repository';
import { pool } from '../../../lib/db';

interface InvoiceRow {
  id: string;
  number: string | null;
  status: 'draft' | 'final';
  client_cif: string;
  client_name: string;
  client_fiscal_address: string;
  base_amount: string;
  vat_amount: string;
  total_amount: string;
  created_at: Date;
  finalized_at: Date | null;
}

function rowToInvoice(row: InvoiceRow): Invoice {
  return {
    id: row.id,
    number: row.number,
    status: row.status,
    clientCif: row.client_cif,
    clientName: row.client_name,
    clientFiscalAddress: row.client_fiscal_address,
    baseAmount: Number(row.base_amount),
    vatAmount: Number(row.vat_amount),
    totalAmount: Number(row.total_amount),
    createdAt: row.created_at.toISOString(),
    finalizedAt: row.finalized_at ? row.finalized_at.toISOString() : null,
  };
}

export const postgresInvoiceRepository: InvoiceRepository = {
  async add(invoice) {
    await pool.query(
      `INSERT INTO invoices
        (id, "number", status, client_cif, client_name, client_fiscal_address,
         base_amount, vat_amount, total_amount, created_at, finalized_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)`,
      [
        invoice.id,
        invoice.number,
        invoice.status,
        invoice.clientCif,
        invoice.clientName,
        invoice.clientFiscalAddress,
        invoice.baseAmount,
        invoice.vatAmount,
        invoice.totalAmount,
        invoice.createdAt,
        invoice.finalizedAt,
      ],
    );
  },

  async getById(id) {
    const { rows } = await pool.query<InvoiceRow>('SELECT * FROM invoices WHERE id = $1', [id]);
    return rows.length ? rowToInvoice(rows[0]) : undefined;
  },

  async removeById(id) {
    await pool.query('DELETE FROM invoices WHERE id = $1', [id]);
  },

  async update(invoice) {
    await pool.query(
      `UPDATE invoices SET
        "number" = $2, status = $3, client_cif = $4, client_name = $5,
        client_fiscal_address = $6, base_amount = $7, vat_amount = $8,
        total_amount = $9, created_at = $10, finalized_at = $11
       WHERE id = $1`,
      [
        invoice.id,
        invoice.number,
        invoice.status,
        invoice.clientCif,
        invoice.clientName,
        invoice.clientFiscalAddress,
        invoice.baseAmount,
        invoice.vatAmount,
        invoice.totalAmount,
        invoice.createdAt,
        invoice.finalizedAt,
      ],
    );
  },

  async countFinal() {
    const { rows } = await pool.query<{ count: number }>(
      `SELECT COUNT(*)::int AS count FROM invoices WHERE status = 'final'`,
    );
    return rows[0].count;
  },

  async getFiltered(filters) {
    const { rows } = await pool.query<InvoiceRow>(
      `SELECT * FROM invoices
       WHERE ($1::text IS NULL OR status = $1)
         AND ($2::text IS NULL OR client_cif = $2)
       ORDER BY created_at ASC`,
      [filters.status ?? null, filters.clientCif ?? null],
    );
    return rows.map(rowToInvoice);
  },
};

export async function clearInvoices(): Promise<void> {
  await pool.query('DELETE FROM invoices');
}
