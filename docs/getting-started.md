# Getting Started

## Prerequisites

- [Bun](https://bun.sh) 1.1+
- [Rust](https://rustup.rs) with `wasm32-unknown-unknown` target
- [Soroban CLI](https://soroban.stellar.org/docs/getting-started/setup)
- PostgreSQL 15+
- Redis 7+ (optional — API falls back to direct DB queries without it)

## Setup

```bash
# Install JS dependencies
bun install

# Add Rust wasm target for Soroban
rustup target add wasm32-unknown-unknown

# Copy and configure environment
cp apps/api/.env.example apps/api/.env
# Edit apps/api/.env with your DATABASE_URL and optional REDIS_URL

# Run DB migrations
psql $DATABASE_URL -f apps/api/src/migrations/001_init.sql
```

## Development

```bash
# Start all services
bun run dev

# Or individually:
bun run dev:webapp     # Next.js on http://localhost:3000
bun run dev:api        # Hono API on http://localhost:3001
bun run dev:contracts  # Watch Rust contracts
```

## Deploying Contracts

```bash
# Build contracts
cd apps/contracts
cargo build --release --target wasm32-unknown-unknown

# Deploy to testnet
soroban contract deploy \
  --wasm target/wasm32-unknown-unknown/release/real_estate_token.wasm \
  --network testnet
```
