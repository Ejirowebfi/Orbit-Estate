# Orbit Estate

Orbit Estate is a decentralized real estate finance platform built on the Stellar blockchain. It combines fractional property ownership through tokenization with a full DeFi lending protocol, allowing users to buy shares in real-world properties and use those shares as collateral to borrow against them — all enforced on-chain via Soroban smart contracts.

---

## Table of Contents

- [Overview](#overview)
- [How It Works](#how-it-works)
- [Architecture](#architecture)
- [Smart Contracts](#smart-contracts)
- [Backend API](#backend-api)
- [Frontend](#frontend)
- [Shared Library](#shared-library)
- [Data Flow](#data-flow)
- [Database Schema](#database-schema)
- [Caching Layer](#caching-layer)
- [Getting Started](#getting-started)
- [Development](#development)
- [Testing](#testing)
- [Deployment](#deployment)
- [Technology Stack](#technology-stack)
- [Contributing](#contributing)
- [License](#license)

---

## Overview

Traditional real estate investment requires large capital, is illiquid, and is inaccessible to most people. Orbit Estate solves this by:

1. **Tokenizing properties** — each property is represented as a fixed supply of on-chain shares (e.g. 10,000 shares per property). Anyone can buy fractional shares, giving them proportional ownership.
2. **DeFi lending** — property share holders can deposit into lending pools or use their shares as collateral to borrow stablecoins/XLM. Collateral ratios and liquidation are enforced automatically by smart contracts.
3. **KYC/AML compliance on-chain** — property transfers are gated by KYC approval stored in the smart contract, satisfying regulatory requirements without a centralized gatekeeper.

---

## How It Works

### Property Tokenization

When a property is listed on Orbit Estate:

1. A property record is created in the database with metadata (name, location, total value, token symbol).
2. The `RealEstateTokenContract` is initialized on Stellar with a fixed `total_shares` supply (e.g. 10,000) assigned to the property owner.
3. The owner can sell shares to investors. Each share represents `total_value / total_shares` USD of the property.
4. If `kyc_required` is set on the token, the contract's `transfer` function will reject any transfer to an address that hasn't been KYC-approved via `approve_kyc`.
5. Share balances are stored in the contract's persistent storage, keyed by `(address, property_id)`.

### DeFi Lending

Each lending pool is an independent `LendingPoolContract` instance on Stellar:

1. **Depositors** call `deposit(amount)` to add liquidity. Their deposit is tracked per-address.
2. **Borrowers** call `borrow(amount, collateral_property, collateral_shares, collateral_value)`. The contract enforces:
   - `collateral_value >= amount × collateral_ratio_bps / 10000`
   - `available_liquidity (total_deposits - total_borrowed) >= amount`
3. The loan is stored on-chain with the borrower's address as the key.
4. **Repayment** — the borrower calls `repay()`, which clears the loan and reduces `total_borrowed`.
5. **Liquidation** — any address can call `liquidate(borrower, current_collateral_value)`. If the current collateral value has dropped below the required ratio, the loan is cleared and the pool's `total_borrowed` is reduced. The liquidator receives the collateral (handled at the application layer).

### Interest Rates

Interest rates are stored in the contract as basis points (e.g. `650` = 6.5%). Interest accrual calculation happens off-chain in the API and is tracked in the `loans` table. The contract enforces the collateral ratio at borrow time; interest enforcement is a planned on-chain feature.

### Privacy

Pools can be marked `is_private = true` at initialization. Private pools are hidden from public listings and accessible only to whitelisted institutional participants. This is enforced at the API layer; on-chain privacy features using Stellar's confidential transaction capabilities are on the roadmap.

---

## Architecture

```
orbit-estate/
├── apps/
│   ├── webapp/          # Next.js 14 frontend (TypeScript + Tailwind CSS)
│   ├── contracts/       # Soroban smart contracts (Rust)
│   │   ├── real-estate-token/   # Property share token contract
│   │   └── lending-pool/        # DeFi lending pool contract
│   ├── shared/          # Shared TypeScript types, API client, wallet hook
│   └── api/             # Hono REST API (Bun runtime, PostgreSQL, Redis)
├── docs/                # Architecture and setup documentation
└── scripts/             # DB migration and contract deployment scripts
```

The project is a Bun monorepo using workspaces. The `shared` package is consumed by both `webapp` and `api`, ensuring type safety across the full stack.

---

## Smart Contracts

Both contracts are written in Rust using the [Soroban SDK](https://soroban.stellar.org) and compiled to WebAssembly for deployment on Stellar.

### `real-estate-token`

Manages fractional ownership shares for a single property.

**Storage keys:**
| Key | Type | Description |
|---|---|---|
| `Token(property_id)` | `PropertyToken` | Token metadata (total shares, owner, KYC flag) |
| `Balance(address, property_id)` | `u64` | Share balance for an address |
| `KycApproved(address)` | `bool` | Whether an address has passed KYC |

**Functions:**

| Function | Auth | Description |
|---|---|---|
| `initialize(property_id, total_shares, owner, kyc_required)` | owner | Creates the token and assigns all shares to owner |
| `transfer(from, to, property_id, amount)` | from | Transfers shares; enforces KYC on recipient if required |
| `approve_kyc(admin, user)` | admin | Marks a user as KYC-approved |
| `balance(owner, property_id)` | none | Returns share balance |

**KYC enforcement:** If `kyc_required` is `true` on the token, `transfer` checks `KycApproved(to)` in persistent storage. If not approved, the transaction panics with `"KYC required"`.

---

### `lending-pool`

Manages a single lending pool: deposits, loans, and liquidations.

Interest rates and collateral ratios are stored in basis points (BPS), where `10000 = 100%`.

**Storage keys:**
| Key | Type | Description |
|---|---|---|
| `Pool` | `Pool` | Pool config and aggregate totals |
| `Deposit(address)` | `i128` | Total deposited by an address |
| `Loan(address)` | `Loan` | Active loan for a borrower |

**Functions:**

| Function | Auth | Description |
|---|---|---|
| `initialize(admin, interest_rate_bps, collateral_ratio_bps, is_private)` | admin | Creates the pool |
| `deposit(depositor, amount)` | depositor | Adds liquidity to the pool |
| `borrow(borrower, amount, collateral_property, collateral_shares, collateral_value)` | borrower | Opens a loan; enforces collateral ratio and liquidity check |
| `repay(borrower)` | borrower | Closes the loan and frees liquidity |
| `liquidate(liquidator, borrower, current_collateral_value)` | liquidator | Liquidates an undercollateralized position |
| `get_loan(borrower)` | none | Returns the active loan or `None` |
| `get_pool()` | none | Returns pool state |

**Collateral enforcement:**
```
required_collateral = borrow_amount × collateral_ratio_bps / 10000
assert collateral_value >= required_collateral
```

**Liquidation condition:**
```
min_collateral = borrowed_amount × collateral_ratio_bps / 10000
assert current_collateral_value < min_collateral  // position must be unhealthy
```

---

## Backend API

The API is a [Hono](https://hono.dev) application running on [Bun](https://bun.sh). It serves as the data layer between the frontend and PostgreSQL, with optional Redis caching.

**Base URL:** `http://localhost:3001`

### Endpoints

#### Properties

| Method | Path | Description |
|---|---|---|
| `GET` | `/properties` | List properties (paginated, filterable by `location`) |
| `GET` | `/properties/:id` | Get a single property |
| `POST` | `/properties` | Create a new property listing |

**Query params for `GET /properties`:**
- `page` (default: `1`)
- `limit` (default: `20`)
- `location` — case-insensitive substring filter on the `location` column

#### Lending

| Method | Path | Description |
|---|---|---|
| `GET` | `/lending/pools` | List lending pools (paginated) |
| `GET` | `/lending/pools/:id` | Get a single pool |
| `POST` | `/lending/pools` | Create a new lending pool |
| `POST` | `/lending/pools/:id/deposit` | Record a deposit into a pool |
| `POST` | `/lending/pools/:id/borrow` | Record a borrow against a pool |

#### Health

| Method | Path | Description |
|---|---|---|
| `GET` | `/health` | Returns `{ status: "ok", service: "orbit-estate-api" }` |

### Response Format

All list endpoints return:
```json
{
  "data": [...],
  "page": 1,
  "limit": 20
}
```

All error responses return:
```json
{ "error": "Not found" }
```

---

## Frontend

The frontend is a [Next.js 14](https://nextjs.org) app using the App Router, TypeScript, and Tailwind CSS.

### Pages

| Route | Description |
|---|---|
| `/` | Landing page with platform overview and feature cards |
| `/properties` | Paginated property listings fetched from the API |
| `/properties/[id]` | Property detail: value stats, share availability bar, metadata |
| `/lending` | Lending pool listings with Borrow button per pool |

### Components

| Component | Description |
|---|---|
| `Header` | Top navigation with links to Properties and Lending; contains `WalletButton` |
| `WalletButton` | Connects/disconnects Freighter wallet; shows truncated Stellar address when connected |
| `PropertiesList` | Fetches and renders property cards; links to detail pages |
| `PropertyDetail` | Fetches a single property; shows stats grid and share distribution bar |
| `LendingPoolsList` | Fetches and renders pool cards; opens `BorrowModal` on click |
| `BorrowModal` | Wallet-aware borrow form: prompts wallet connect if not connected, enforces collateral ratio client-side, submits to API |

### Wallet Integration

Wallet connection uses the [Freighter](https://www.freighter.app) browser extension via `@stellar/freighter-api`. The `useWallet` hook (in `apps/shared`) handles:
- Auto-reconnect on page load if already authorized
- `connect()` — requests access and reads address + network passphrase
- `disconnect()` — clears local state
- Error state for when Freighter is not installed

---

## Shared Library

`@orbit-estate/shared` is a TypeScript package consumed by both `webapp` and `api`.

### Types

```typescript
Property          // id, name, location, totalValue, availableShares, totalShares, tokenSymbol, metadata?
PropertyMetadata  // description, imageUrl, documents, kycRequired
LendingPool       // id, name, totalDeposits, totalBorrowed, interestRate, collateralRatio, isPrivate
LoanPosition      // id, borrower, poolId, collateralPropertyId, borrowedAmount, collateralValue, interestAccrued, createdAt
UserProfile       // stellarAddress, kycVerified, propertyShares, loanPositions
Network           // 'mainnet' | 'testnet' | 'futurenet'
```

### Utilities (`stellar.ts`)

| Function | Description |
|---|---|
| `formatStellarAddress(address)` | Truncates to `GXXXXX...XXXX` format |
| `stroopsToXLM(stroops)` | Converts stroops to XLM (÷ 10,000,000) |
| `xlmToStroops(xlm)` | Converts XLM to stroops (× 10,000,000) |
| `calculateLTV(borrowed, collateral)` | Returns loan-to-value ratio |
| `isLiquidatable(borrowed, collateral, ratio)` | Returns `true` if LTV exceeds `1 / collateralRatio` |

### API Client (`api.ts`)

Typed fetch wrapper pointing to `NEXT_PUBLIC_API_URL` (defaults to `http://localhost:3001`):

```typescript
api.properties.list(page?, limit?, location?)  // GET /properties
api.properties.get(id)                          // GET /properties/:id
api.lending.pools(page?, limit?)                // GET /lending/pools
api.lending.pool(id)                            // GET /lending/pools/:id
api.lending.borrow(poolId, { borrower, amount, collateralPropertyId, collateralValue })
api.lending.deposit(poolId, { depositor, amount })
```

---

## Data Flow

```
User Browser
    │
    ├─ Read path ──► Next.js page
    │                    │
    │                    ▼
    │              API (Hono/Bun)
    │                    │
    │              Redis cache? ──► hit: return cached JSON
    │                    │ miss
    │                    ▼
    │              PostgreSQL
    │
    └─ Write path ─► Freighter wallet signs tx
                         │
                         ▼
                   Stellar network
                         │
                         ▼
                   Soroban contract
                   (enforces KYC, collateral, liquidation)
                         │
                         ▼
                   API records result in PostgreSQL
                   (invalidates Redis cache)
```

Read operations (browsing properties, viewing pools) go through the API and are served from Redis when available. Write operations (transferring shares, borrowing, repaying) are signed by the user's Freighter wallet and submitted directly to Stellar. The API then records the outcome in PostgreSQL and invalidates the relevant cache keys.

---

## Database Schema

```sql
-- Properties listed on the platform
properties (
  id              UUID PRIMARY KEY,
  name            TEXT,
  location        TEXT,
  total_value     NUMERIC,
  available_shares BIGINT,
  total_shares    BIGINT,
  token_symbol    TEXT UNIQUE,
  kyc_required    BOOLEAN DEFAULT false,
  created_at      TIMESTAMPTZ
)

-- Lending pools
lending_pools (
  id               UUID PRIMARY KEY,
  name             TEXT,
  interest_rate    NUMERIC,       -- e.g. 0.065 = 6.5%
  collateral_ratio NUMERIC,       -- e.g. 1.5 = 150%
  is_private       BOOLEAN,
  total_deposits   NUMERIC,
  total_borrowed   NUMERIC,
  created_at       TIMESTAMPTZ
)

-- Individual deposits into pools
deposits (
  id         UUID PRIMARY KEY,
  pool_id    UUID REFERENCES lending_pools,
  depositor  TEXT,               -- Stellar address
  amount     NUMERIC,
  created_at TIMESTAMPTZ
)

-- Active and historical loans
loans (
  id                    UUID PRIMARY KEY,
  pool_id               UUID REFERENCES lending_pools,
  borrower              TEXT,    -- Stellar address
  borrowed_amount       NUMERIC,
  collateral_property_id UUID REFERENCES properties,
  collateral_value      NUMERIC,
  repaid_at             TIMESTAMPTZ,
  created_at            TIMESTAMPTZ
)
```

---

## Caching Layer

Redis is optional. Set `REDIS_URL` in `apps/api/.env` to enable it. When Redis is unavailable or not configured, all requests fall back to direct PostgreSQL queries with no change in behavior.

| Endpoint | TTL | Cache key |
|---|---|---|
| `GET /properties` | 30 seconds | `properties:{page}:{limit}:{location}` |
| `GET /lending/pools` | 10 seconds | `lending:pools:{page}:{limit}` |

Cache is invalidated (key deleted) on every `POST` to the corresponding resource. Individual `GET /:id` endpoints are not cached — they always hit the database.

---

## Getting Started

### Prerequisites

- [Bun](https://bun.sh) 1.1+
- [Rust](https://rustup.rs) stable + `wasm32-unknown-unknown` target
- [Soroban CLI](https://soroban.stellar.org/docs/getting-started/setup)
- PostgreSQL 15+
- Redis 7+ (optional)

### Installation

```bash
# 1. Install all JS dependencies and build Rust contracts
bun run install:all

# 2. Configure the API environment
cp apps/api/.env.example apps/api/.env
# Edit apps/api/.env:
#   DATABASE_URL=postgres://user:pass@localhost:5432/orbit_estate
#   REDIS_URL=redis://localhost:6379   (optional)

# 3. Create the database and run migrations
createdb orbit_estate
bun run migrate

# 4. Start everything
bun run dev
```

The webapp will be available at `http://localhost:3000` and the API at `http://localhost:3001`.

---

## Development

```bash
bun run dev:webapp      # Next.js dev server on :3000 (hot reload)
bun run dev:api         # Hono API on :3001 (file watch via --watch)
bun run dev:contracts   # cargo watch on Rust contracts

bun run build           # Build all packages (shared → webapp → api → contracts)
bun run lint            # ESLint across webapp and api
bun run typecheck       # tsc --noEmit across webapp and api
```

### Environment Variables

| Variable | Required | Default | Description |
|---|---|---|---|
| `DATABASE_URL` | Yes | — | PostgreSQL connection string |
| `REDIS_URL` | No | — | Redis connection string; caching disabled if absent |
| `PORT` | No | `3001` | API server port |
| `NEXT_PUBLIC_API_URL` | No | `http://localhost:3001` | API base URL used by the frontend |

---

## Testing

### Smart Contracts

```bash
cd apps/contracts
cargo test
```

Tests use `soroban_sdk::testutils` with `mock_all_auths()` for auth simulation.

**`real-estate-token` tests (5):**
- Initialize and verify balance
- Transfer without KYC requirement
- Transfer blocked when KYC required and recipient not approved
- Transfer succeeds after KYC approval
- Transfer panics on insufficient balance

**`lending-pool` tests (6):**
- Deposit increases pool total
- Borrow creates loan; repay clears it
- Borrow panics when collateral is insufficient
- Borrow panics when pool has insufficient liquidity
- Liquidate clears an undercollateralized position
- Liquidate panics when position is still healthy

### API

```bash
bun test --cwd apps/api
```

Tests use Bun's built-in test runner with `mock.module` to mock the database and Redis cache. No live database required.

---

## Deployment

### Deploy Smart Contracts

```bash
# Builds and deploys both contracts to testnet
NETWORK=testnet bash scripts/deploy-contracts.sh
```

The script outputs the deployed contract IDs. Add them to your environment:
```
NEXT_PUBLIC_TOKEN_CONTRACT=<contract-id>
NEXT_PUBLIC_POOL_CONTRACT=<contract-id>
```

### Run Migrations

```bash
DATABASE_URL=postgres://... bun run migrate
```

This runs all `.sql` files in `apps/api/src/migrations/` in order.

---

## Technology Stack

| Layer | Technology | Version |
|---|---|---|
| Frontend | Next.js | 14.2 |
| Frontend | React | 18.3 |
| Frontend | Tailwind CSS | 3.4 |
| API | Hono | 4.3 |
| API runtime | Bun | 1.1+ |
| Database | PostgreSQL | 15+ |
| Cache | Redis | 7+ |
| Smart Contracts | Soroban (Rust) | SDK 21 |
| Blockchain | Stellar | — |
| Wallet | Freighter | — |
| Language | TypeScript | 5.4 |
| Monorepo | Bun workspaces | — |
| Linting | ESLint + Prettier | — |

---

## Contributing

- Match existing code patterns — read the relevant files before writing new ones
- Maintain full TypeScript type safety; avoid `any`
- Write tests for new features (contract tests with `cargo test`, API tests with `bun test`)
- Use conventional commit messages: `feat:`, `fix:`, `chore:`, `docs:`
- Do not push directly to `main` — open a pull request

---

## License

MIT
