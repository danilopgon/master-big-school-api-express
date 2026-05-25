CREATE TABLE IF NOT EXISTS invoices (
  id UUID PRIMARY KEY,
  "number" VARCHAR(10),
  status TEXT NOT NULL CHECK (status IN ('draft', 'final')),
  client_cif TEXT NOT NULL,
  client_name TEXT NOT NULL,
  client_fiscal_address TEXT NOT NULL,
  base_amount NUMERIC(12, 2) NOT NULL,
  vat_amount NUMERIC(12, 2) NOT NULL,
  total_amount NUMERIC(12, 2) NOT NULL,
  created_at TIMESTAMPTZ NOT NULL,
  finalized_at TIMESTAMPTZ
);
