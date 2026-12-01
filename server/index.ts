import fs from 'node:fs';
import { Hono } from 'hono';
import { bodyLimit } from 'hono/body-limit';
import { serve } from '@hono/node-server';
import { serveStatic } from '@hono/node-server/serve-static';
import { config, paths } from './config.ts';
import './db.ts';
import { account } from './routes/account.ts';
import { designs, shared } from './routes/designs.ts';
import { fonts, uploads } from './routes/files.ts';
import { brand } from './routes/brand.ts';
import { templates } from './routes/templates.ts';

const app = new Hono();

app.use('/api/*', bodyLimit({ maxSize: config.maxUploadBytes + 1024 * 1024 }));

app.route('/api/account', account);
app.route('/api/designs', designs);
app.route('/api/shared', shared);
app.route('/api/uploads', uploads);
app.route('/api/fonts', fonts);
app.route('/api/brand', brand);
app.route('/api/templates', templates);
app.all('/api/*', (c) => c.json({ error: 'Not found' }, 404));

if (fs.existsSync(paths.client)) {
  app.use('/assets/*', serveStatic({ root: paths.client, onFound: (_p, c) => c.header('Cache-Control', 'public, max-age=31536000, immutable') }));
  app.use('*', serveStatic({ root: paths.client }));
  app.get('*', (c) => c.html(fs.readFileSync(`${paths.client}/index.html`, 'utf8')));
} else if (config.production) {
  console.warn('No client build found. Run `npm run build` first.');
}

app.onError((err, c) => {
  console.error(err);
  return c.json({ error: 'Something went wrong on the server.' }, 500);
});

serve({ fetch: app.fetch, port: config.port }, ({ port }) => {
  console.log(`Poat is running on http://localhost:${port}`);
});
