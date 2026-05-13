# Architecture

## Overview

Orbit Estate is a monorepo with four workspaces:

```
apps/
├── webapp/      Next.js 14 frontend
├── contracts/   Soroban smart contracts (Rust)
├── shared/      Shared TypeScript types and utilities
└── api/         Hono backend API (Bun runtime)
```

## Data Flow

1. User connects Stellar wallet in the webapp
2. Webapp reads property/pool data from the API (cached via Redis)
3. Transactions (transfer, borrow, repay) are signed client-side and submitted to Stellar
4. Smart contracts enforce KYC, collateral ratios, and liquidation rules on-chain
5. API indexes on-chain events into PostgreSQL for fast querying

## Caching

- `GET /properties` — 30s Redis TTL, keyed by page/limit/location
- `GET /lending/pools` — 10s Redis TTL, keyed by page/limit
- Cache invalidated on every write operation
- Falls back to direct PostgreSQL when Redis is unavailable

## Smart Contracts

### real-estate-token
- `initialize(property_id, total_shares, owner, kyc_required)`
- `transfer(from, to, property_id, amount)` — enforces KYC if required
- `approve_kyc(admin, user)`
- `balance(owner, property_id) → u64`

### lending-pool
- `initialize(admin, interest_rate_bps, collateral_ratio_bps, is_private)`
- `deposit(depositor, amount)`
- `borrow(borrower, amount, collateral_property, collateral_shares, collateral_value)`
- `repay(borrower)`
- `liquidate(liquidator, borrower, current_collateral_value)`
