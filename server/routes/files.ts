import fs from 'node:fs';
import path from 'node:path';
import { Hono } from 'hono';
import { config, paths } from '../config.ts';
import { db } from '../db.ts';
import { newId, requireUser, type Env } from '../auth.ts';

const IMAGE_TYPES: Record<string, string> = {
  'image/png': 'png',
  'image/jpeg': 'jpg',
  'image/webp': 'webp',
  'image/gif': 'gif',
  'image/svg+xml': 'svg',
  'image/avif': 'avif',
};

const MODEL_TYPES: Record<string, string> = {
  glb: 'model/gltf-binary',
  gltf: 'model/gltf+json',
};

const UPLOAD_EXT: Record<string, string> = {
  ...IMAGE_TYPES,
  ...Object.fromEntries(Object.entries(MODEL_TYPES).map(([ext, mime]) => [mime, ext])),
};

const FONT_TYPES: Record<string, string> = {
  ttf: 'font/ttf',
  otf: 'font/otf',
  woff: 'font/woff',
  woff2: 'font/woff2',
};

type UploadRow = { id: string; name: string; mime: string; size: number; width: number | null; height: number | null; created_at: number };
type FontRow = { id: string; family: string; file: string; created_at: number };

const uploadUrl = (id: string) => `/api/uploads/${id}/file`;
const fontUrl = (id: string) => `/api/fonts/${id}/file`;

function sendFile(file: string, mime: string) {
  if (!fs.existsSync(file)) return new Response('Not found', { status: 404 });
  return new Response(fs.readFileSync(file), {
    headers: {
      'Content-Type': mime,
      'Cache-Control': 'private, max-age=31536000, immutable',
      'Content-Security-Policy': "default-src 'none'; style-src 'unsafe-inline'; sandbox",
      'X-Content-Type-Options': 'nosniff',
    },
  });
}

export const uploads = new Hono<Env>();

uploads.get('/:id/file', (c) => {
  const row = db.prepare('SELECT id, mime FROM uploads WHERE id = ?').get(c.req.param('id')) as
    | Pick<UploadRow, 'id' | 'mime'>
    | undefined;
  if (!row) return c.text('Not found', 404);
  return sendFile(path.join(paths.uploads, `${row.id}.${UPLOAD_EXT[row.mime]}`), row.mime);
});

uploads.use('*', requireUser);

uploads.get('/', (c) => {
  const rows = db
    .prepare('SELECT id, name, mime, size, width, height, created_at FROM uploads WHERE user_id = ? ORDER BY created_at DESC')
    .all(c.get('user').id) as UploadRow[];
  return c.json(rows.map((r) => ({ ...r, url: uploadUrl(r.id) })));
});

uploads.post('/', async (c) => {
  const form = await c.req.formData();
  const file = form.get('file');
  if (!(file instanceof File)) return c.json({ error: 'No file attached' }, 400);
  const modelExt = path.extname(file.name).slice(1).toLowerCase();
  const mime = MODEL_TYPES[modelExt] ?? file.type;
  const ext = UPLOAD_EXT[mime];
  if (!ext) return c.json({ error: 'That file type isn’t supported. Try PNG, JPG, WebP, GIF, SVG, GLB or glTF.' }, 415);
  if (file.size > config.maxUploadBytes) return c.json({ error: 'That file is too big.' }, 413);

  const id = newId(16);
  const width = Number(form.get('width')) || null;
  const height = Number(form.get('height')) || null;
  fs.writeFileSync(path.join(paths.uploads, `${id}.${ext}`), Buffer.from(await file.arrayBuffer()));
  db.prepare(
    'INSERT INTO uploads (id, user_id, name, mime, size, width, height, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
  ).run(id, c.get('user').id, file.name.slice(0, 200), mime, file.size, width, height, Date.now());

  return c.json({ id, name: file.name, mime, size: file.size, width, height, url: uploadUrl(id) }, 201);
});

uploads.delete('/:id', (c) => {
  const row = db.prepare('SELECT id, mime FROM uploads WHERE id = ? AND user_id = ?').get(c.req.param('id'), c.get('user').id) as
    | Pick<UploadRow, 'id' | 'mime'>
    | undefined;
  if (row) {
    fs.rmSync(path.join(paths.uploads, `${row.id}.${UPLOAD_EXT[row.mime]}`), { force: true });
    db.prepare('DELETE FROM uploads WHERE id = ?').run(row.id);
  }
  return c.json({ ok: true });
});

export const fonts = new Hono<Env>();

fonts.get('/:id/file', (c) => {
  const row = db.prepare('SELECT file FROM fonts WHERE id = ?').get(c.req.param('id')) as Pick<FontRow, 'file'> | undefined;
  if (!row) return c.text('Not found', 404);
  const ext = path.extname(row.file).slice(1);
  return sendFile(path.join(paths.fonts, row.file), FONT_TYPES[ext] ?? 'application/octet-stream');
});

fonts.use('*', requireUser);

fonts.get('/', (c) => {
  const rows = db.prepare('SELECT id, family, file, created_at FROM fonts WHERE user_id = ? ORDER BY family').all(c.get('user').id) as FontRow[];
  return c.json(rows.map((r) => ({ id: r.id, family: r.family, url: fontUrl(r.id) })));
});

fonts.post('/', async (c) => {
  const form = await c.req.formData();
  const file = form.get('file');
  if (!(file instanceof File)) return c.json({ error: 'No file attached' }, 400);
  const ext = path.extname(file.name).slice(1).toLowerCase();
  if (!FONT_TYPES[ext]) return c.json({ error: 'Upload a TTF, OTF, WOFF or WOFF2 file.' }, 415);
  if (file.size > config.maxUploadBytes) return c.json({ error: 'That font file is too big.' }, 413);

  const family = String(form.get('family') || path.basename(file.name, path.extname(file.name))).trim().slice(0, 80);
  const id = newId(16);
  const stored = `${id}.${ext}`;
  fs.writeFileSync(path.join(paths.fonts, stored), Buffer.from(await file.arrayBuffer()));
  db.prepare('INSERT INTO fonts (id, user_id, family, file, created_at) VALUES (?, ?, ?, ?, ?)').run(
    id,
    c.get('user').id,
    family,
    stored,
    Date.now(),
  );
  return c.json({ id, family, url: fontUrl(id) }, 201);
});

fonts.delete('/:id', (c) => {
  const row = db.prepare('SELECT id, file FROM fonts WHERE id = ? AND user_id = ?').get(c.req.param('id'), c.get('user').id) as
    | Pick<FontRow, 'id' | 'file'>
    | undefined;
  if (row) {
    fs.rmSync(path.join(paths.fonts, row.file), { force: true });
    db.prepare('DELETE FROM fonts WHERE id = ?').run(row.id);
  }
  return c.json({ ok: true });
});
