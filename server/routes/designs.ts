import { Hono } from 'hono';
import { db } from '../db.ts';
import { newId, requireUser, type Env } from '../auth.ts';

type DesignRow = {
  id: string;
  title: string;
  width: number;
  height: number;
  doc: string;
  thumbnail: string | null;
  share_id: string | null;
  created_at: number;
  updated_at: number;
};

type DesignInput = {
  title?: string;
  width?: number;
  height?: number;
  doc?: unknown;
  thumbnail?: string | null;
};

const MAX_THUMBNAIL = 400_000;

export const designs = new Hono<Env>();
designs.use('*', requireUser);

function serialize(row: DesignRow, withDoc: boolean) {
  return {
    id: row.id,
    title: row.title,
    width: row.width,
    height: row.height,
    thumbnail: row.thumbnail,
    shareId: row.share_id,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    ...(withDoc ? { doc: JSON.parse(row.doc) } : {}),
  };
}

function findOwned(id: string, userId: string) {
  return db.prepare('SELECT * FROM designs WHERE id = ? AND user_id = ?').get(id, userId) as DesignRow | undefined;
}

designs.get('/', (c) => {
  const rows = db
    .prepare(
      `SELECT id, title, width, height, thumbnail, share_id, created_at, updated_at, '{}' AS doc
       FROM designs WHERE user_id = ? ORDER BY updated_at DESC`,
    )
    .all(c.get('user').id) as DesignRow[];
  return c.json(rows.map((r) => serialize(r, false)));
});

designs.get('/:id', (c) => {
  const row = findOwned(c.req.param('id'), c.get('user').id);
  if (!row) return c.json({ error: 'Design not found' }, 404);
  return c.json(serialize(row, true));
});

designs.post('/', async (c) => {
  const body = await c.req.json<DesignInput>();
  if (!body.width || !body.height || !body.doc) return c.json({ error: 'width, height and doc are required' }, 400);

  const now = Date.now();
  const row: DesignRow = {
    id: newId(9),
    title: body.title?.trim() || 'Untitled design',
    width: body.width,
    height: body.height,
    doc: JSON.stringify(body.doc),
    thumbnail: null,
    share_id: null,
    created_at: now,
    updated_at: now,
  };
  db.prepare(
    `INSERT INTO designs (id, user_id, title, width, height, doc, thumbnail, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, NULL, ?, ?)`,
  ).run(row.id, c.get('user').id, row.title, row.width, row.height, row.doc, now, now);
  return c.json(serialize(row, true), 201);
});

designs.patch('/:id', async (c) => {
  const row = findOwned(c.req.param('id'), c.get('user').id);
  if (!row) return c.json({ error: 'Design not found' }, 404);

  const body = await c.req.json<DesignInput>();
  if (body.title !== undefined) row.title = body.title.trim() || 'Untitled design';
  if (body.width) row.width = body.width;
  if (body.height) row.height = body.height;
  if (body.doc !== undefined) row.doc = JSON.stringify(body.doc);
  if (body.thumbnail !== undefined) {
    row.thumbnail = body.thumbnail && body.thumbnail.length <= MAX_THUMBNAIL ? body.thumbnail : null;
  }
  row.updated_at = Date.now();

  db.prepare(
    `UPDATE designs SET title = ?, width = ?, height = ?, doc = ?, thumbnail = ?, updated_at = ? WHERE id = ?`,
  ).run(row.title, row.width, row.height, row.doc, row.thumbnail, row.updated_at, row.id);
  return c.json({ updatedAt: row.updated_at });
});

designs.post('/:id/copy', (c) => {
  const row = findOwned(c.req.param('id'), c.get('user').id);
  if (!row) return c.json({ error: 'Design not found' }, 404);

  const now = Date.now();
  const copy: DesignRow = { ...row, id: newId(9), title: `${row.title} (copy)`, share_id: null, created_at: now, updated_at: now };
  db.prepare(
    `INSERT INTO designs (id, user_id, title, width, height, doc, thumbnail, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
  ).run(copy.id, c.get('user').id, copy.title, copy.width, copy.height, copy.doc, copy.thumbnail, now, now);
  return c.json(serialize(copy, false), 201);
});

designs.put('/:id/share', async (c) => {
  const row = findOwned(c.req.param('id'), c.get('user').id);
  if (!row) return c.json({ error: 'Design not found' }, 404);
  const { enabled } = await c.req.json<{ enabled: boolean }>();
  const shareId = enabled ? (row.share_id ?? newId(12)) : null;
  db.prepare('UPDATE designs SET share_id = ? WHERE id = ?').run(shareId, row.id);
  return c.json({ shareId });
});

designs.delete('/:id', (c) => {
  db.prepare('DELETE FROM designs WHERE id = ? AND user_id = ?').run(c.req.param('id'), c.get('user').id);
  return c.json({ ok: true });
});

export const shared = new Hono();

shared.get('/:shareId', (c) => {
  const row = db.prepare('SELECT * FROM designs WHERE share_id = ?').get(c.req.param('shareId')) as
    | (DesignRow & { user_id: string })
    | undefined;
  if (!row) return c.json({ error: 'This link doesn’t work any more.' }, 404);
  const fonts = db.prepare('SELECT id, family FROM fonts WHERE user_id = ?').all(row.user_id) as { id: string; family: string }[];
  return c.json({
    title: row.title,
    width: row.width,
    height: row.height,
    doc: JSON.parse(row.doc),
    fonts: fonts.map((f) => ({ id: f.id, family: f.family, url: `/api/fonts/${f.id}/file` })),
  });
});
