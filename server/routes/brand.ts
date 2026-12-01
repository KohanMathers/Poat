import { Hono } from 'hono';
import { db } from '../db.ts';
import { requireUser, type Env } from '../auth.ts';

type BrandRow = { colors: string; heading: string | null; body: string | null; logos: string };
type BrandKit = { colors: string[]; heading: string | null; body: string | null; logos: string[] };

export const brand = new Hono<Env>();
brand.use('*', requireUser);

function load(userId: string): BrandKit {
  const row = db.prepare('SELECT colors, heading, body, logos FROM brand_kits WHERE user_id = ?').get(userId) as BrandRow | undefined;
  if (!row) return { colors: [], heading: null, body: null, logos: [] };
  return { colors: JSON.parse(row.colors), heading: row.heading, body: row.body, logos: JSON.parse(row.logos) };
}

brand.get('/', (c) => c.json(load(c.get('user').id)));

brand.put('/', async (c) => {
  const input = await c.req.json<Partial<BrandKit>>();
  const kit = { ...load(c.get('user').id), ...input };
  const colors = (kit.colors ?? []).filter((x) => /^#[0-9a-f]{6}$/i.test(x)).slice(0, 48);
  const logos = (kit.logos ?? []).filter((x) => typeof x === 'string' && x.startsWith('/api/uploads/')).slice(0, 24);

  db.prepare(
    `INSERT INTO brand_kits (user_id, colors, heading, body, logos, updated_at) VALUES (?, ?, ?, ?, ?, ?)
     ON CONFLICT(user_id) DO UPDATE SET colors = excluded.colors, heading = excluded.heading,
       body = excluded.body, logos = excluded.logos, updated_at = excluded.updated_at`,
  ).run(c.get('user').id, JSON.stringify(colors), kit.heading || null, kit.body || null, JSON.stringify(logos), Date.now());

  return c.json({ colors, heading: kit.heading || null, body: kit.body || null, logos });
});
