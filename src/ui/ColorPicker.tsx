import { useEffect, useState, type ReactNode } from 'react';
import { Plus } from 'lucide-react';
import { DEFAULT_COLORS, documentColors, normalizeHex } from '../lib/colors';
import { useEditor } from '../editor/store';
import { useAssets } from '../editor/assets';
import { Popover } from './Popover';

interface Props {
  value: string;
  onChange: (color: string) => void;
  trigger: (props: { open: boolean; toggle: () => void; ref: (el: HTMLElement | null) => void }) => ReactNode;
  allowTransparent?: boolean;
}

export function ColorPicker({ value, onChange, trigger, allowTransparent }: Props) {
  return (
    <Popover trigger={trigger} className="color-popover">
      <ColorPanel value={value} onChange={onChange} allowTransparent={allowTransparent} />
    </Popover>
  );
}

export function ColorPanel({ value, onChange, allowTransparent }: Omit<Props, 'trigger'>) {
  const pages = useEditor((s) => s.pages);
  const brand = useAssets((s) => s.brand.colors);
  const docColors = documentColors(pages);
  const [hex, setHex] = useState(value);
  useEffect(() => setHex(value), [value]);

  return (
    <div className="color-panel">
      <div className="color-panel__custom">
        <label className="swatch swatch--picker" title="Pick any colour">
          <Plus size={16} />
          <input type="color" value={normalizeHex(value) ?? '#000000'} onChange={(e) => onChange(e.target.value)} />
        </label>
        <input
          className="hex-input"
          value={hex}
          spellCheck={false}
          onChange={(e) => {
            setHex(e.target.value);
            const v = normalizeHex(e.target.value);
            if (v) onChange(v);
          }}
          onBlur={() => setHex(value)}
        />
      </div>

      {docColors.length > 0 && <Swatches title="Document colours" colors={docColors} value={value} onPick={onChange} />}
      {brand.length > 0 && <Swatches title="Brand colours" colors={brand} value={value} onPick={onChange} />}
      <Swatches
        title="Default colours"
        colors={allowTransparent ? ['transparent', ...DEFAULT_COLORS] : DEFAULT_COLORS}
        value={value}
        onPick={onChange}
      />
    </div>
  );
}

function Swatches({ title, colors, value, onPick }: { title: string; colors: string[]; value: string; onPick: (c: string) => void }) {
  return (
    <div className="swatch-group">
      <h4>{title}</h4>
      <div className="swatch-grid">
        {colors.map((c) => (
          <button
            key={c}
            type="button"
            className={`swatch${c.toLowerCase() === value.toLowerCase() ? ' is-current' : ''}${c === 'transparent' ? ' swatch--none' : ''}`}
            style={{ background: c }}
            aria-label={c}
            title={c === 'transparent' ? 'No colour' : c.toUpperCase()}
            onClick={() => onPick(c)}
          />
        ))}
      </div>
    </div>
  );
}

export function ColorDot({ color }: { color: string }) {
  return <span className={`color-dot${color === 'transparent' ? ' swatch--none' : ''}`} style={{ background: color }} />;
}
