import crypto from 'node:crypto';

export interface Invoice {
  id: string;
  number: string | null;
  status: 'draft' | 'final';
  clientCif: string;
  clientName: string;
  clientFiscalAddress: string;
  baseAmount: number;
  vatAmount: number;
  totalAmount: number;
  createdAt: string;
  finalizedAt: string | null;
}

export interface CreateInvoiceInput {
  clientCif: string;
  clientName: string;
  clientFiscalAddress: string;
  baseAmount: number;
  vatAmount: number;
}

export class NotFoundError extends Error {}
export class ConflictError extends Error {}

export function buildInvoiceNumber(sequence: number): string {
  return `BT${String(sequence).padStart(3, '0')}`;
}

export function finalizeInvoice(invoice: Invoice, sequence: number): Invoice {
  return {
    ...invoice,
    status: 'final',
    number: buildInvoiceNumber(sequence),
    finalizedAt: new Date().toISOString(),
  };
}

export function buildDraftInvoice(input: CreateInvoiceInput): Invoice {
  return {
    id: crypto.randomUUID(),
    number: null,
    status: 'draft',
    clientCif: input.clientCif,
    clientName: input.clientName,
    clientFiscalAddress: input.clientFiscalAddress,
    baseAmount: input.baseAmount,
    vatAmount: input.vatAmount,
    totalAmount: input.baseAmount + input.vatAmount,
    createdAt: new Date().toISOString(),
    finalizedAt: null,
  };
}
