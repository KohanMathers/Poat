import fs from 'node:fs';
import path from 'node:path';
import { Hono } from 'hono';
import { paths } from '../config.ts';

type Template = { id: string; title: string; category: string; width: number; height: number; doc: unknown };

function loadTemplates(): Template[] {
  if (!fs.existsSync(paths.templates)) return [];
  return fs
    .readdirSync(paths.templates)
    .filter((f) => f.endsWith('.json'))
    .sort()
    .map((f) => {
      const raw = JSON.parse(fs.readFileSync(path.join(paths.templates, f), 'utf8'));
      return { id: path.basename(f, '.json'), ...raw };
    });
}

const all = loadTemplates();

export const templates = new Hono();

templates.get('/', (c) => c.json(all));
