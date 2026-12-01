import type { Page } from './types';

export const DEFAULT_COLORS = [
  '#000000', '#545454', '#737373', '#a6a6a6', '#d9d9d9', '#ffffff',
  '#e5484d', '#f76b15', '#ffc53d', '#46a758', '#12a594', '#0090ff',
  '#3e63dd', '#6e56cf', '#d6409f', '#ffd1dc', '#fff4b8', '#c7ebe5',
  '#1d3557', '#2b4c3f', '#7a2e1f', '#f3e9dc', '#e8d5b7', '#b08968',
];

export function documentColors(pages: Page[]): string[] {
  const seen = new Set<string>();
  for (const page of pages) {
    seen.add(page.background.toLowerCase());
    for (const el of page.elements) {
      if (el.type === 'text') seen.add(el.fill.toLowerCase());
      if (el.type === 'shape') {
        seen.add(el.fill.toLowerCase());
        if (el.strokeWidth > 0) seen.add(el.stroke.toLowerCase());
      }
      if (el.type === 'line') seen.add(el.stroke.toLowerCase());
      if (el.type === 'model' && el.src.startsWith('builtin:')) seen.add(el.color.toLowerCase());
    }
  }
  seen.delete('transparent');
  return [...seen].filter((c) => /^#[0-9a-f]{6}$/.test(c)).slice(0, 18);
}

export function normalizeHex(input: string): string | null {
  let v = input.trim().replace(/^#/, '').toLowerCase();
  if (/^[0-9a-f]{3}$/.test(v)) v = v.split('').map((c) => c + c).join('');
  return /^[0-9a-f]{6}$/.test(v) ? `#${v}` : null;
}

export function readableOn(hex: string) {
  const v = normalizeHex(hex);
  if (!v) return '#000000';
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(v.slice(i, i + 2), 16) / 255);
  const lum = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  return lum > 0.6 ? '#000000' : '#ffffff';
}
