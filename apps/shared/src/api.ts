import type { Property, LendingPool, LoanPosition } from './types';

const BASE_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3001';

async function get<T>(path: string): Promise<T> {
  const res = await fetch(`${BASE_URL}${path}`);
  if (!res.ok) throw new Error(`API error ${res.status}: ${path}`);
  return res.json() as Promise<T>;
}

async function post<T>(path: string, body: unknown): Promise<T> {
  const res = await fetch(`${BASE_URL}${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  if (!res.ok) throw new Error(`API error ${res.status}: ${path}`);
  return res.json() as Promise<T>;
}

export interface PaginatedResponse<T> {
  data: T[];
  page: number;
  limit: number;
}

export const api = {
  properties: {
    list: (page = 1, limit = 20, location?: string) => {
      const q = new URLSearchParams({ page: String(page), limit: String(limit) });
      if (location) q.set('location', location);
      return get<PaginatedResponse<Property>>(`/properties?${q}`);
    },
    get: (id: string) => get<Property>(`/properties/${id}`),
  },
  lending: {
    pools: (page = 1, limit = 20) => {
      const q = new URLSearchParams({ page: String(page), limit: String(limit) });
      return get<PaginatedResponse<LendingPool>>(`/lending/pools?${q}`);
    },
    pool: (id: string) => get<LendingPool>(`/lending/pools/${id}`),
    borrow: (poolId: string, body: {
      borrower: string;
      amount: number;
      collateralPropertyId: string;
      collateralValue: number;
    }) => post<LoanPosition>(`/lending/pools/${poolId}/borrow`, body),
    deposit: (poolId: string, body: { depositor: string; amount: number }) =>
      post<{ success: boolean }>(`/lending/pools/${poolId}/deposit`, body),
  },
};
