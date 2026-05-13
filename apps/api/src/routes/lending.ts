import { Hono } from 'hono';
import { db } from '../db';
import { cacheGet, cacheSet, cacheDel } from '../cache';

const POOLS_CACHE_TTL = 10; // seconds

export const lendingRouter = new Hono();

lendingRouter.get('/pools', async (c) => {
  const page = c.req.query('page') ?? '1';
  const limit = c.req.query('limit') ?? '20';
  const cacheKey = `lending:pools:${page}:${limit}`;

  const cached = await cacheGet(cacheKey);
  if (cached) return c.json(JSON.parse(cached));

  const offset = (parseInt(page) - 1) * parseInt(limit);
  const rows = await db`SELECT * FROM lending_pools LIMIT ${parseInt(limit)} OFFSET ${offset}`;
  const result = { data: rows, page: parseInt(page), limit: parseInt(limit) };
  await cacheSet(cacheKey, JSON.stringify(result), POOLS_CACHE_TTL);
  return c.json(result);
});

lendingRouter.get('/pools/:id', async (c) => {
  const { id } = c.req.param();
  const rows = await db`SELECT * FROM lending_pools WHERE id = ${id} LIMIT 1`;
  if (!rows.length) return c.json({ error: 'Not found' }, 404);
  return c.json(rows[0]);
});

lendingRouter.post('/pools', async (c) => {
  const body = await c.req.json();
  const [row] = await db`
    INSERT INTO lending_pools (name, interest_rate, collateral_ratio, is_private)
    VALUES (${body.name}, ${body.interestRate}, ${body.collateralRatio}, ${body.isPrivate ?? false})
    RETURNING *
  `;
  await cacheDel(`lending:pools:*`);
  return c.json(row, 201);
});

lendingRouter.post('/pools/:id/deposit', async (c) => {
  const { id } = c.req.param();
  const { amount, depositor } = await c.req.json();
  await db`
    UPDATE lending_pools
    SET total_deposits = total_deposits + ${amount}
    WHERE id = ${id}
  `;
  await db`
    INSERT INTO deposits (pool_id, depositor, amount) VALUES (${id}, ${depositor}, ${amount})
  `;
  await cacheDel(`lending:pools:*`);
  return c.json({ success: true });
});

lendingRouter.post('/pools/:id/borrow', async (c) => {
  const { id } = c.req.param();
  const body = await c.req.json();
  const [loan] = await db`
    INSERT INTO loans (pool_id, borrower, borrowed_amount, collateral_property_id, collateral_value)
    VALUES (${id}, ${body.borrower}, ${body.amount}, ${body.collateralPropertyId}, ${body.collateralValue})
    RETURNING *
  `;
  await db`UPDATE lending_pools SET total_borrowed = total_borrowed + ${body.amount} WHERE id = ${id}`;
  await cacheDel(`lending:pools:*`);
  return c.json(loan, 201);
});
