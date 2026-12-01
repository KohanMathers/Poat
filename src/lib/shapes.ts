import type { ShapeKind } from './types';

function polygon(sides: number, rotation = -90) {
  const pts: string[] = [];
  for (let i = 0; i < sides; i++) {
    const a = ((rotation + (360 / sides) * i) * Math.PI) / 180;
    pts.push(`${(50 + 50 * Math.cos(a)).toFixed(2)} ${(50 + 50 * Math.sin(a)).toFixed(2)}`);
  }
  return `M${pts.join(' L')} Z`;
}

function star(points: number, inner: number) {
  const pts: string[] = [];
  for (let i = 0; i < points * 2; i++) {
    const r = i % 2 === 0 ? 50 : 50 * inner;
    const a = ((-90 + (180 / points) * i) * Math.PI) / 180;
    pts.push(`${(50 + r * Math.cos(a)).toFixed(2)} ${(50 + r * Math.sin(a)).toFixed(2)}`);
  }
  return `M${pts.join(' L')} Z`;
}

export const SHAPE_PATHS: Partial<Record<ShapeKind, string>> = {
  triangle: 'M50 0 L100 100 L0 100 Z',
  'right-triangle': 'M0 0 L100 100 L0 100 Z',
  diamond: 'M50 0 L100 50 L50 100 L0 50 Z',
  pentagon: polygon(5),
  hexagon: polygon(6, 0),
  octagon: polygon(8, 22.5),
  star: star(5, 0.42),
  'star-6': star(6, 0.55),
  burst: star(16, 0.78),
  heart:
    'M50 92 C47 90 6 64 3 36 C1 18 13 5 28 5 C38 5 46 11 50 20 C54 11 62 5 72 5 C87 5 99 18 97 36 C94 64 53 90 50 92 Z',
  arrow: 'M0 32 L58 32 L58 6 L100 50 L58 94 L58 68 L0 68 Z',
  chevron: 'M0 0 L68 0 L100 50 L68 100 L0 100 L32 50 Z',
  cross: 'M34 0 L66 0 L66 34 L100 34 L100 66 L66 66 L66 100 L34 100 L34 66 L0 66 L0 34 L34 34 Z',
  parallelogram: 'M24 0 L100 0 L76 100 L0 100 Z',
  trapezoid: 'M20 0 L80 0 L100 100 L0 100 Z',
  speech: 'M10 0 L90 0 Q100 0 100 10 L100 64 Q100 74 90 74 L40 74 L18 100 L22 74 L10 74 Q0 74 0 64 L0 10 Q0 0 10 0 Z',
  arch: 'M0 100 L0 50 A50 50 0 0 1 100 50 L100 100 Z',
  blob: 'M83 17 C97 31 101 56 90 75 C79 94 54 104 33 96 C12 88 -3 65 1 44 C5 23 24 4 46 1 C62 -1 73 7 83 17 Z',
};

export const SHAPE_LIBRARY: { kind: ShapeKind; label: string }[] = [
  { kind: 'rect', label: 'Square' },
  { kind: 'rounded', label: 'Rounded square' },
  { kind: 'ellipse', label: 'Circle' },
  { kind: 'triangle', label: 'Triangle' },
  { kind: 'right-triangle', label: 'Right triangle' },
  { kind: 'diamond', label: 'Diamond' },
  { kind: 'pentagon', label: 'Pentagon' },
  { kind: 'hexagon', label: 'Hexagon' },
  { kind: 'octagon', label: 'Octagon' },
  { kind: 'star', label: 'Star' },
  { kind: 'star-6', label: 'Six-point star' },
  { kind: 'burst', label: 'Burst' },
  { kind: 'heart', label: 'Heart' },
  { kind: 'arrow', label: 'Arrow' },
  { kind: 'chevron', label: 'Chevron' },
  { kind: 'cross', label: 'Plus' },
  { kind: 'parallelogram', label: 'Parallelogram' },
  { kind: 'trapezoid', label: 'Trapezoid' },
  { kind: 'speech', label: 'Speech bubble' },
  { kind: 'arch', label: 'Arch' },
  { kind: 'blob', label: 'Blob' },
];

export function shapePreviewPath(kind: ShapeKind): string {
  if (kind === 'rect') return 'M0 0 H100 V100 H0 Z';
  if (kind === 'rounded') return 'M16 0 H84 Q100 0 100 16 V84 Q100 100 84 100 H16 Q0 100 0 84 V16 Q0 0 16 0 Z';
  if (kind === 'ellipse') return 'M50 0 A50 50 0 1 1 49.99 0 Z';
  return SHAPE_PATHS[kind] ?? '';
}

export function scalePath(d: string, sx: number, sy: number): string {
  const out: string[] = [];
  const re = /([MLHVCSQTAZmlhvcsqtaz])([^MLHVCSQTAZmlhvcsqtaz]*)/g;
  for (const [, cmd, args] of d.matchAll(re)) {
    const n = (args.match(/-?\d*\.?\d+(?:e-?\d+)?/gi) ?? []).map(Number);
    const up = cmd.toUpperCase();
    let mapped: number[];
    if (up === 'A') {
      mapped = n.map((v, i) => {
        const k = i % 7;
        return k === 0 || k === 5 ? v * sx : k === 1 || k === 6 ? v * sy : v;
      });
    } else if (up === 'H') {
      mapped = n.map((v) => v * sx);
    } else if (up === 'V') {
      mapped = n.map((v) => v * sy);
    } else {
      mapped = n.map((v, i) => (i % 2 === 0 ? v * sx : v * sy));
    }
    out.push(cmd + mapped.map((v) => +v.toFixed(2)).join(' '));
  }
  return out.join('');
}
