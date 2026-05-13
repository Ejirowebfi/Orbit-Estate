CREATE TABLE IF NOT EXISTS properties (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  location TEXT NOT NULL,
  total_value NUMERIC NOT NULL,
  available_shares BIGINT NOT NULL,
  total_shares BIGINT NOT NULL,
  token_symbol TEXT NOT NULL UNIQUE,
  kyc_required BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS lending_pools (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  interest_rate NUMERIC NOT NULL,
  collateral_ratio NUMERIC NOT NULL,
  is_private BOOLEAN NOT NULL DEFAULT false,
  total_deposits NUMERIC NOT NULL DEFAULT 0,
  total_borrowed NUMERIC NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS deposits (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  pool_id UUID NOT NULL REFERENCES lending_pools(id),
  depositor TEXT NOT NULL,
  amount NUMERIC NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS loans (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  pool_id UUID NOT NULL REFERENCES lending_pools(id),
  borrower TEXT NOT NULL,
  borrowed_amount NUMERIC NOT NULL,
  collateral_property_id UUID REFERENCES properties(id),
  collateral_value NUMERIC NOT NULL,
  repaid_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
