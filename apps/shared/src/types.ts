export interface Property {
  id: string;
  name: string;
  location: string;
  totalValue: number;
  availableShares: number;
  totalShares: number;
  tokenSymbol: string;
  metadata?: PropertyMetadata;
}

export interface PropertyMetadata {
  description?: string;
  imageUrl?: string;
  documents?: string[];
  kycRequired: boolean;
}

export interface LendingPool {
  id: string;
  name: string;
  totalDeposits: number;
  totalBorrowed: number;
  interestRate: number;
  collateralRatio: number;
  isPrivate: boolean;
}

export interface LoanPosition {
  id: string;
  borrower: string;
  poolId: string;
  collateralPropertyId: string;
  borrowedAmount: number;
  collateralValue: number;
  interestAccrued: number;
  createdAt: string;
}

export interface UserProfile {
  stellarAddress: string;
  kycVerified: boolean;
  propertyShares: Record<string, number>;
  loanPositions: LoanPosition[];
}

export type Network = 'mainnet' | 'testnet' | 'futurenet';
