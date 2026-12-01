import { Hono } from 'hono';
import { config } from '../config.ts';
import { db } from '../db.ts';
import { currentUser, endSession, hashPassword, newId, startSession, verifyPassword } from '../auth.ts';

export const account = new Hono();

account.get('/me', (c) => {
  return c.json({ user: currentUser(c), allowSignup: config.allowSignup });
});

account.post('/signup', async (c) => {
  if (!config.allowSignup) return c.json({ error: 'Sign-ups are turned off on this server.' }, 403);

  const body = await c.req.json<{ email?: string; name?: string; password?: string }>();
  const email = body.email?.trim().toLowerCase() ?? '';
  const name = body.name?.trim() || email.split('@')[0];
  const password = body.password ?? '';

  if (!/^[^\s@]+@[^\s@]+$/.test(email)) return c.json({ error: 'That email address doesn’t look right.' }, 400);
  if (password.length < 8) return c.json({ error: 'Use at least 8 characters for your password.' }, 400);

  const taken = db.prepare('SELECT 1 FROM users WHERE email = ?').get(email);
  if (taken) return c.json({ error: 'There’s already an account with that email.' }, 409);

  const id = newId();
  db.prepare('INSERT INTO users (id, email, name, password_hash, created_at) VALUES (?, ?, ?, ?, ?)').run(
    id,
    email,
    name,
    await hashPassword(password),
    Date.now(),
  );
  startSession(c, id);
  return c.json({ user: { id, email, name } });
});

account.post('/login', async (c) => {
  const body = await c.req.json<{ email?: string; password?: string }>();
  const row = db
    .prepare('SELECT id, email, name, password_hash FROM users WHERE email = ?')
    .get(body.email?.trim() ?? '') as { id: string; email: string; name: string; password_hash: string } | undefined;

  if (!row || !(await verifyPassword(body.password ?? '', row.password_hash))) {
    return c.json({ error: 'Wrong email or password.' }, 401);
  }
  startSession(c, row.id);
  return c.json({ user: { id: row.id, email: row.email, name: row.name } });
});

account.post('/logout', (c) => {
  endSession(c);
  return c.json({ ok: true });
});
