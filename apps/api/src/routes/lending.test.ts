import { describe, it, expect, mock } from 'bun:test';
import { Hono } from 'hono';

const mockPools = [
  { id: '1', name: 'Prime Pool', interest_rate: 0.065, collateral_ratio: 1.5, is_private: false, total_deposits: 1000000, total_borrowed: 0 },
];

mock.module('../src/db', () => ({
  db: async () => mockPools,
}));

mock.module('../src/cache', () => ({
  cacheGet: async () => null,
  cacheSet: async () => {},
  cacheDel: async () => {},
}));

const { lendingRouter } = await import('../src/routes/lending');
const app = new Hono().route('/lending', lendingRouter);

describe('GET /lending/pools', () => {
  it('returns paginated pools', async () => {
    const res = await app.request('/lending/pools');
    expect(res.status).toBe(200);
    const body = await res.json() as { data: unknown[] };
    expect(Array.isArray(body.data)).toBe(true);
  });
});

describe('GET /lending/pools/:id', () => {
  it('returns 200 for existing pool', async () => {
    const res = await app.request('/lending/pools/1');
    expect(res.status).toBe(200);
  });

  it('returns 404 for missing pool', async () => {
    mock.module('../src/db', () => ({ db: async () => [] }));
    const { lendingRouter: r } = await import('../src/routes/lending');
    const a = new Hono().route('/lending', r);
    const res = await a.request('/lending/pools/nonexistent');
    expect(res.status).toBe(404);
  });
});
