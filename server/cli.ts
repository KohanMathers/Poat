import { randomBytes } from 'node:crypto';
import { db } from './db.ts';
import { hashPassword } from './auth.ts';

const HELP = `Poat admin commands

  npm run poat -- users                          List accounts
  npm run poat -- reset-password <email> [new]   Set a new password (one is made up if you leave it out)

In Docker:
  docker compose exec poat node server/cli.ts reset-password you@example.com
`;

const [command, ...args] = process.argv.slice(2);

async function main() {
  switch (command) {
    case 'users': {
      const rows = db.prepare('SELECT email, name, created_at FROM users ORDER BY created_at').all() as {
        email: string;
        name: string;
        created_at: number;
      }[];
      if (!rows.length) return console.log('No accounts yet.');
      for (const r of rows) console.log(`${r.email}\t${r.name}\tjoined ${new Date(r.created_at).toISOString().slice(0, 10)}`);
      return;
    }

    case 'reset-password': {
      const [email, given] = args;
      if (!email) return fail('Which account? Usage: reset-password <email> [new password]');
      const user = db.prepare('SELECT id FROM users WHERE email = ?').get(email.trim()) as { id: string } | undefined;
      if (!user) return fail(`There's no account for ${email}.`);
      if (given !== undefined && given.length < 8) return fail('Passwords need at least 8 characters.');

      const password = given ?? randomBytes(9).toString('base64url');
      db.prepare('UPDATE users SET password_hash = ? WHERE id = ?').run(await hashPassword(password), user.id);
      db.prepare('DELETE FROM sessions WHERE user_id = ?').run(user.id);
      console.log(`Password for ${email} has been reset. They've been signed out everywhere.`);
      if (!given) console.log(`New password: ${password}`);
      return;
    }

    default:
      console.log(HELP);
      if (command && command !== 'help') process.exitCode = 1;
  }
}

function fail(message: string) {
  console.error(message);
  process.exitCode = 1;
}

await main();
