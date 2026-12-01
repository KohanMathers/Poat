import { useState } from 'react';
import { Dialog } from '../ui/Dialog';
import { SIZE_PRESETS } from '../lib/presets';
import { resizeDesign, useEditor } from './store';

export function ResizeDialog({ onClose }: { onClose: () => void }) {
  const [width, setWidth] = useState(() => String(useEditor.getState().width));
  const [height, setHeight] = useState(() => String(useEditor.getState().height));
  const [scale, setScale] = useState(true);

  const w = Math.round(Number(width));
  const h = Math.round(Number(height));
  const valid = w >= 16 && h >= 16 && w <= 10000 && h <= 10000;

  return (
    <Dialog title="Resize design" onClose={onClose} width={480}>
      <div className="dialog__body">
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

        <div className="preset-list">
          {SIZE_PRESETS.map((p) => (
            <button
              key={p.id}
              type="button"
              className={`preset-row${w === p.width && h === p.height ? ' is-active' : ''}`}
              onClick={() => {
                setWidth(String(p.width));
                setHeight(String(p.height));
              }}
            >
              <span>{p.label}</span>
              <span className="muted">{p.note ?? `${p.width} × ${p.height} px`}</span>
            </button>
          ))}
        </div>

        <label className="check">
          <input type="checkbox" checked={scale} onChange={(e) => setScale(e.target.checked)} />
          Scale content to fit the new size
        </label>
      </div>
      <footer className="dialog__footer">
        <button className="btn" onClick={onClose}>
          Cancel
        </button>
        <button
          className="btn btn--primary"
          disabled={!valid}
          onClick={() => {
            resizeDesign(w, h, scale);
            onClose();
          }}
        >
          Resize
        </button>
      </footer>
    </Dialog>
  );
}
