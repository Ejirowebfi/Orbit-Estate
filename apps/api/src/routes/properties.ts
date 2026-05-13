import { Hono } from 'hono';
import { db } from '../db';
import { cacheGet, cacheSet, cacheDel } from '../cache';

const CACHE_TTL = 30; // seconds

export const propertiesRouter = new Hono();

propertiesRouter.get('/', async (c) => {
  const page = c.req.query('page') ?? '1';
  const limit = c.req.query('limit') ?? '20';
  const location = c.req.query('location') ?? '';
  const cacheKey = `properties:${page}:${limit}:${location}`;

  const cached = await cacheGet(cacheKey);
  if (cached) return c.json(JSON.parse(cached));

  const offset = (parseInt(page) - 1) * parseInt(limit);
  const rows = location
    ? await db`SELECT * FROM properties WHERE location ILIKE ${'%' + location + '%'} LIMIT ${parseInt(limit)} OFFSET ${offset}`
    : await db`SELECT * FROM properties LIMIT ${parseInt(limit)} OFFSET ${offset}`;

  const result = { data: rows, page: parseInt(page), limit: parseInt(limit) };
  await cacheSet(cacheKey, JSON.stringify(result), CACHE_TTL);
  return c.json(result);
});

propertiesRouter.get('/:id', async (c) => {
  const { id } = c.req.param();
  const rows = await db`SELECT * FROM properties WHERE id = ${id} LIMIT 1`;
  if (!rows.length) return c.json({ error: 'Not found' }, 404);
  return c.json(rows[0]);
});

propertiesRouter.post('/', async (c) => {
  const body = await c.req.json();
  const [row] = await db`
    INSERT INTO properties (name, location, total_value, available_shares, total_shares, token_symbol)
    VALUES (${body.name}, ${body.location}, ${body.totalValue}, ${body.totalShares}, ${body.totalShares}, ${body.tokenSymbol})
    RETURNING *
  `;
  await cacheDel(`properties:*`);
  return c.json(row, 201);
});
