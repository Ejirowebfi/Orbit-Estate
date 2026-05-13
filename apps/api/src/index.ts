import { Hono } from 'hono';
import { cors } from 'hono/cors';
import { logger } from 'hono/logger';
import { propertiesRouter } from './routes/properties';
import { lendingRouter } from './routes/lending';

const app = new Hono();

app.use('*', cors());
app.use('*', logger());

app.get('/health', (c) => c.json({ status: 'ok', service: 'orbit-estate-api' }));

app.route('/properties', propertiesRouter);
app.route('/lending', lendingRouter);

const PORT = parseInt(process.env.PORT ?? '3001');
console.log(`Orbit Estate API running on port ${PORT}`);

export default {
  port: PORT,
  fetch: app.fetch,
};
