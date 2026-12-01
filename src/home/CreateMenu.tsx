import { useState } from 'react';
import { Search } from 'lucide-react';
import { SIZE_PRESETS } from '../lib/presets';
import { createBlank } from './create';

export function CreateMenu() {
  const [query, setQuery] = useState('');
  const [width, setWidth] = useState('1080');
  const [height, setHeight] = useState('1080');
  const [busy, setBusy] = useState(false);

  const q = query.trim().toLowerCase();
  const presets = SIZE_PRESETS.filter((p) => !q || `${p.label} ${p.group}`.toLowerCase().includes(q));
  const w = Number(width);
  const h = Number(height);
  const valid = w >= 16 && h >= 16 && w <= 10000 && h <= 10000;

  async function create(width: number, height: number, title?: string) {
    setBusy(true);
    try {
      await createBlank(width, height, title);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="create-menu">
      <div className="search-field">
        <Search size={16} />
        <input autoFocus placeholder="What would you like to make?" value={query} onChange={(e) => setQuery(e.target.value)} />
      </div>
      <div className="create-menu__list">
        {presets.map((p) => (
          <button key={p.id} type="button" className="preset-row" disabled={busy} onClick={() => create(p.width, p.height)}>
            <PresetShape width={p.width} height={p.height} />
            <span>{p.label}</span>
            <span className="muted">{p.note ?? `${p.width} × ${p.height} px`}</span>
          </button>
        ))}
        {!presets.length && <p className="empty-note">No sizes match. Try a custom size below.</p>}
      </div>
      <div className="create-menu__custom">
        <h4>Custom size</h4>
        <div className="size-inputs">
          <label>
            Width
            <input inputMode="numeric" value={width} onChange={(e) => setWidth(e.target.value)} />
          </label>
          <span className="size-inputs__x">×</span>
          <label>
            Height
            <input inputMode="numeric" value={height} onChange={(e) => setHeight(e.target.value)} />
          </label>
          <span className="size-inputs__unit">px</span>
        </div>
        <button className="btn btn--primary btn--block" disabled={!valid || busy} onClick={() => create(Math.round(w), Math.round(h))}>
          Create new design
        </button>
      </div>
    </div>
  );
}

export function PresetShape({ width, height }: { width: number; height: number }) {
  const s = 18 / Math.max(width, height);
  return (
    <span className="preset-shape">
      <span style={{ width: Math.max(4, width * s), height: Math.max(4, height * s) }} />
    </span>
  );
}
