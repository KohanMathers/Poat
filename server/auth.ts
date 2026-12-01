import { randomBytes, scrypt, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';
import type { Context, MiddlewareHandler } from 'hono';
import { deleteCookie, getCookie, setCookie } from 'hono/cookie';
import { config } from './config.ts';
import { db } from './db.ts';

const scryptAsync = promisify(scrypt) as (pw: string, salt: Buffer, len: number) => Promise<Buffer>;

const SESSION_COOKIE = 'poat_session';
const SESSION_DAYS = 60;

export type User = { id: string; email: string; name: string };
export type Env = { Variables: { user: User } };

export function newId(bytes = 12) {
  return randomBytes(bytes).toString('base64url');
}

export async function hashPassword(password: string) {
  const salt = randomBytes(16);
  const hash = await scryptAsync(password, salt, 64);
  return `${salt.toString('base64')}:${hash.toString('base64')}`;
}

export async function verifyPassword(password: string, stored: string) {
  const [salt, hash] = stored.split(':');
  if (!salt || !hash) return false;
  const expected = Buffer.from(hash, 'base64');
  const actual = await scryptAsync(password, Buffer.from(salt, 'base64'), expected.length);
  return timingSafeEqual(actual, expected);
}

export function startSession(c: Context, userId: string) {
  const id = newId(24);
  const expires = Date.now() + SESSION_DAYS * 86_400_000;
  db.prepare('INSERT INTO sessions (id, user_id, expires_at) VALUES (?, ?, ?)').run(id, userId, expires);
  setCookie(c, SESSION_COOKIE, id, {
    httpOnly: true,
    sameSite: 'Lax',
    secure: config.secureCookies,
    path: '/',
    maxAge: SESSION_DAYS * 86_400,
  });
}

export function endSession(c: Context) {
  const id = getCookie(c, SESSION_COOKIE);
  if (id) db.prepare('DELETE FROM sessions WHERE id = ?').run(id);
  deleteCookie(c, SESSION_COOKIE, { path: '/' });
}

export function currentUser(c: Context): User | null {
  const id = getCookie(c, SESSION_COOKIE);
  if (!id) return null;
  const row = db
    .prepare(
      `SELECT u.id, u.email, u.name FROM sessions s JOIN users u ON u.id = s.user_id
       WHERE s.id = ? AND s.expires_at > ?`,
    )
    .get(id, Date.now()) as User | undefined;
  return row ?? null;
}

export const requireUser: MiddlewareHandler<Env> = async (c, next) => {
  const user = currentUser(c);
  if (!user) return c.json({ error: 'Not signed in' }, 401);
  c.set('user', user);
  await next();
};
