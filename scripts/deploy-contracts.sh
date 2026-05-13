#!/usr/bin/env bash
# Deploy Soroban contracts to Stellar testnet
set -euo pipefail

NETWORK="${NETWORK:-testnet}"
CONTRACTS_DIR="$(dirname "$0")/../apps/contracts"

echo "Building contracts..."
cd "$CONTRACTS_DIR"
cargo build --release --target wasm32-unknown-unknown

echo "Deploying real-estate-token to $NETWORK..."
TOKEN_ID=$(soroban contract deploy \
  --wasm target/wasm32-unknown-unknown/release/real_estate_token.wasm \
  --network "$NETWORK")
echo "real-estate-token: $TOKEN_ID"

echo "Deploying lending-pool to $NETWORK..."
POOL_ID=$(soroban contract deploy \
  --wasm target/wasm32-unknown-unknown/release/lending_pool.wasm \
  --network "$NETWORK")
echo "lending-pool: $POOL_ID"

echo ""
echo "Deployment complete. Add these to your .env:"
echo "NEXT_PUBLIC_TOKEN_CONTRACT=$TOKEN_ID"
echo "NEXT_PUBLIC_POOL_CONTRACT=$POOL_ID"
