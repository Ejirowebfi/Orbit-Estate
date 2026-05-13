import { describe, it, expect, mock, beforeEach } from 'bun:test';
import { Hono } from 'hono';

// Mock db and cache before importing the router
const mockRows: Record<string, unknown>[] = [
  { id: '1', name: 'Tower', location: 'NY', total_value: 5000000, available_shares: 4200, total_shares: 10000, token_symbol: 'OE-T' },
];

mock.module('../src/db', () => ({
  db: Object.assign(
    async () => mockRows,
    { sql: async () => mockRows }
  ),
}));

mock.module('../src/cache', () => ({
  cacheGet: async () => null,
  cacheSet: async () => {},
  cacheDel: async () => {},
}));

const { propertiesRouter } = await import('../src/routes/properties');

const app = new Hono().route('/properties', propertiesRouter);

describe('GET /properties', () => {
  it('returns paginated list', async () => {
    const res = await app.request('/properties/');
    expect(res.status).toBe(200);
    const body = await res.json() as { data: unknown[] };
    expect(Array.isArray(body.data)).toBe(true);
  });
});

describe('GET /properties/:id', () => {
  it('returns 200 for existing property', async () => {
    const res = await app.request('/properties/1');
    expect(res.status).toBe(200);
  });

  it('returns 404 for missing property', async () => {
    mock.module('../src/db', () => ({
      db: async () => [],
    }));
    const { propertiesRouter: r } = await import('../src/routes/properties');
    const a = new Hono().route('/properties', r);
    const res = await a.request('/properties/nonexistent');
    expect(res.status).toBe(404);
  });
});
