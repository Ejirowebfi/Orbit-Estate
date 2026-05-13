import type { Network } from './types';

export const STELLAR_NETWORKS: Record<Network, string> = {
  mainnet: 'https://horizon.stellar.org',
  testnet: 'https://horizon-testnet.stellar.org',
  futurenet: 'https://horizon-futurenet.stellar.org',
};

export function formatStellarAddress(address: string): string {
  if (address.length < 10) return address;
  return `${address.slice(0, 6)}...${address.slice(-4)}`;
}

export function stroopsToXLM(stroops: number): number {
  return stroops / 10_000_000;
}

export function xlmToStroops(xlm: number): number {
  return Math.round(xlm * 10_000_000);
}

export function calculateLTV(borrowedAmount: number, collateralValue: number): number {
  if (collateralValue === 0) return 0;
  return borrowedAmount / collateralValue;
}

export function isLiquidatable(
  borrowedAmount: number,
  collateralValue: number,
  collateralRatio: number
): boolean {
  return calculateLTV(borrowedAmount, collateralValue) > 1 / collateralRatio;
}
