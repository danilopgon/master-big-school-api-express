import { describe, it, expect, beforeEach } from 'vitest';
import request from 'supertest';
import { app } from '../app';
import { clearInvoices } from './infrastructure/persistence/invoices.repository';

const validInvoice = {
  clientCif: 'B12345678',
  clientName: 'Empresa Ejemplo S.L.',
  clientFiscalAddress: 'Calle Mayor 1, 28001 Madrid',
  baseAmount: 1000.0,
  vatAmount: 210.0,
};

describe('GET /api/v1/invoices', () => {
  beforeEach(async () => {
    await clearInvoices();
  });

  it('returns 200 with empty list and default pagination when no invoices exist', async () => {
    const res = await request(app).get('/api/v1/invoices');

    expect(res.status).toBe(200);
    expect(res.body.data).toEqual([]);
    expect(res.body.pagination).toMatchObject({
      page: 1,
      limit: 20,
      total: 0,
      totalPages: 0,
    });
  });

  it('filters by status=draft and excludes final invoices', async () => {
    await request(app).post('/api/v1/invoices').send(validInvoice);

    const createRes = await request(app).post('/api/v1/invoices').send(validInvoice);
    await request(app).patch(`/api/v1/invoices/${createRes.body.id}/finalize`);

    const res = await request(app).get('/api/v1/invoices?status=draft');

    expect(res.status).toBe(200);
    expect(res.body.data).toHaveLength(1);
    expect(res.body.data[0].status).toBe('draft');
  });

  it('filters by status=final and excludes draft invoices', async () => {
    await request(app).post('/api/v1/invoices').send(validInvoice);

    const createRes = await request(app).post('/api/v1/invoices').send(validInvoice);
    await request(app).patch(`/api/v1/invoices/${createRes.body.id}/finalize`);

    const res = await request(app).get('/api/v1/invoices?status=final');

    expect(res.status).toBe(200);
    expect(res.body.data).toHaveLength(1);
    expect(res.body.data[0].status).toBe('final');
  });

  it('filters by clientCif', async () => {
    await request(app).post('/api/v1/invoices').send(validInvoice);
    await request(app)
      .post('/api/v1/invoices')
      .send({ ...validInvoice, clientCif: 'A99999999' });

    const res = await request(app).get('/api/v1/invoices?clientCif=A99999999');

    expect(res.status).toBe(200);
    expect(res.body.data).toHaveLength(1);
    expect(res.body.data[0].clientCif).toBe('A99999999');
  });

  it('paginates results and returns correct pagination metadata', async () => {
    for (let i = 0; i < 3; i++) {
      await request(app).post('/api/v1/invoices').send(validInvoice);
    }

    const res = await request(app).get('/api/v1/invoices?page=2&limit=2');

    expect(res.status).toBe(200);
    expect(res.body.data).toHaveLength(1);
    expect(res.body.pagination).toMatchObject({ page: 2, limit: 2, total: 3, totalPages: 2 });
  });
});

describe('POST /api/v1/invoices', () => {
  beforeEach(async () => {
    await clearInvoices();
  });

  it('creates a draft invoice with server-computed totalAmount and null number', async () => {
    const res = await request(app).post('/api/v1/invoices').send(validInvoice);

    expect(res.status).toBe(201);
    expect(res.body.status).toBe('draft');
    expect(res.body.number).toBeNull();
    expect(res.body.totalAmount).toBe(1210.0);
    expect(res.body.finalizedAt).toBeNull();
    expect(res.body.id).toBeDefined();
    expect(res.body.createdAt).toBeDefined();
  });

  it('returns 400 with error details when clientCif is missing', async () => {
    const { clientCif: _cif, ...withoutCif } = validInvoice;

    const res = await request(app).post('/api/v1/invoices').send(withoutCif);

    expect(res.status).toBe(400);
    expect(res.body.message).toBeDefined();
    expect(Array.isArray(res.body.details)).toBe(true);
  });

  it('returns 400 when baseAmount is not a positive number', async () => {
    const res = await request(app)
      .post('/api/v1/invoices')
      .send({ ...validInvoice, baseAmount: -10 });

    expect(res.status).toBe(400);
    expect(res.body.message).toBeDefined();
    expect(res.body.details.some((d: string) => d.includes('baseAmount'))).toBe(true);
  });

  it('returns 400 when vatAmount is missing', async () => {
    const { vatAmount: _vat, ...withoutVat } = validInvoice;

    const res = await request(app).post('/api/v1/invoices').send(withoutVat);

    expect(res.status).toBe(400);
    expect(res.body.message).toBeDefined();
  });
});

describe('GET /api/v1/invoices/:id', () => {
  beforeEach(async () => {
    await clearInvoices();
  });

  it('returns the invoice when it exists', async () => {
    const createRes = await request(app).post('/api/v1/invoices').send(validInvoice);
    const id = createRes.body.id;

    const res = await request(app).get(`/api/v1/invoices/${id}`);

    expect(res.status).toBe(200);
    expect(res.body.id).toBe(id);
    expect(res.body.clientCif).toBe(validInvoice.clientCif);
  });

  it('returns 404 when invoice does not exist', async () => {
    const res = await request(app).get('/api/v1/invoices/00000000-0000-0000-0000-000000000000');

    expect(res.status).toBe(404);
    expect(res.body.message).toBeDefined();
  });
});

describe('DELETE /api/v1/invoices/:id', () => {
  beforeEach(async () => {
    await clearInvoices();
  });

  it('deletes a draft invoice and makes it unreachable', async () => {
    const createRes = await request(app).post('/api/v1/invoices').send(validInvoice);
    const id = createRes.body.id;

    const deleteRes = await request(app).delete(`/api/v1/invoices/${id}`);
    expect(deleteRes.status).toBe(204);

    const getRes = await request(app).get(`/api/v1/invoices/${id}`);
    expect(getRes.status).toBe(404);
  });

  it('returns 404 when invoice does not exist', async () => {
    const res = await request(app).delete('/api/v1/invoices/00000000-0000-0000-0000-000000000000');

    expect(res.status).toBe(404);
    expect(res.body.message).toBeDefined();
  });

  it('returns 409 when trying to delete a final invoice', async () => {
    const createRes = await request(app).post('/api/v1/invoices').send(validInvoice);
    const id = createRes.body.id;
    await request(app).patch(`/api/v1/invoices/${id}/finalize`);

    const res = await request(app).delete(`/api/v1/invoices/${id}`);

    expect(res.status).toBe(409);
    expect(res.body.message).toBeDefined();
  });
});

describe('PATCH /api/v1/invoices/:id/finalize', () => {
  beforeEach(async () => {
    await clearInvoices();
  });

  it('transitions invoice to final: assigns number (BT\\d{3} format) and sets finalizedAt', async () => {
    const createRes = await request(app).post('/api/v1/invoices').send(validInvoice);
    const id = createRes.body.id;

    const res = await request(app).patch(`/api/v1/invoices/${id}/finalize`);

    expect(res.status).toBe(200);
    expect(res.body.status).toBe('final');
    expect(res.body.number).toMatch(/^BT\d{3}$/);
    expect(res.body.finalizedAt).not.toBeNull();
    expect(res.body.id).toBe(id);
  });

  it('assigns sequential invoice numbers across finalizations', async () => {
    const res1 = await request(app).post('/api/v1/invoices').send(validInvoice);
    const res2 = await request(app).post('/api/v1/invoices').send(validInvoice);

    const fin1 = await request(app).patch(`/api/v1/invoices/${res1.body.id}/finalize`);
    const fin2 = await request(app).patch(`/api/v1/invoices/${res2.body.id}/finalize`);

    expect(fin1.body.number).toBe('BT001');
    expect(fin2.body.number).toBe('BT002');
  });

  it('returns 404 when invoice does not exist', async () => {
    const res = await request(app).patch(
      '/api/v1/invoices/00000000-0000-0000-0000-000000000000/finalize',
    );

    expect(res.status).toBe(404);
    expect(res.body.message).toBeDefined();
  });

  it('returns 409 when invoice is already final', async () => {
    const createRes = await request(app).post('/api/v1/invoices').send(validInvoice);
    const id = createRes.body.id;
    await request(app).patch(`/api/v1/invoices/${id}/finalize`);

    const res = await request(app).patch(`/api/v1/invoices/${id}/finalize`);

    expect(res.status).toBe(409);
    expect(res.body.message).toBeDefined();
  });
});
