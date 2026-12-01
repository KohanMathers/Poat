import { useEffect, useMemo, useState } from 'react';
import { Check, ChevronDown, Search } from 'lucide-react';
import { SYSTEM_FONTS, WEB_FONTS, loadFont, webFontStylesheet } from '../lib/fonts';
import { useAssets } from '../editor/assets';
import { Popover } from './Popover';

interface Props {
  value: string;
  onChange: (family: string) => void;
}

export function FontPicker({ value, onChange }: Props) {
  return (
    <Popover
      className="font-popover"
      trigger={({ toggle, ref, open }) => (
        <button ref={ref} type="button" className={`select-btn font-select${open ? ' is-open' : ''}`} onClick={toggle} data-tip="Font">
          <span style={{ fontFamily: `"${value}"` }}>{value}</span>
          <ChevronDown size={15} />
        </button>
      )}
    >
      {(close) => (
        <FontList
          value={value}
          onPick={(f) => {
            loadFont(f);
            onChange(f);
            close();
          }}
        />
      )}
    </Popover>
  );
}

function FontList({ value, onPick }: { value: string; onPick: (f: string) => void }) {
  const [query, setQuery] = useState('');
  const custom = useAssets((s) => s.fonts);
  const brand = useAssets((s) => s.brand);

  useEffect(() => {
    WEB_FONTS.forEach(webFontStylesheet);
  }, []);

  const sections = useMemo(() => {
    const q = query.trim().toLowerCase();
    const filter = (list: string[]) => list.filter((f) => f.toLowerCase().includes(q));
    const brandFonts = [brand.heading, brand.body].filter((f): f is string => !!f);
    return [
      { title: 'Brand fonts', fonts: filter([...new Set(brandFonts)]) },
      { title: 'Uploaded fonts', fonts: filter(custom.map((f) => f.family)) },
      { title: 'All fonts', fonts: filter([...WEB_FONTS, ...SYSTEM_FONTS].sort((a, b) => a.localeCompare(b))) },
    ].filter((s) => s.fonts.length);
  }, [query, custom, brand]);

  return (
    <div className="font-list">
      <div className="search-field">
        <Search size={16} />
        <input autoFocus placeholder="Search fonts" value={query} onChange={(e) => setQuery(e.target.value)} />
      </div>
      <div className="font-list__scroll">
        {sections.map((s) => (
          <div key={s.title}>
            <h4>{s.title}</h4>
            {s.fonts.map((f) => (
              <button key={f} type="button" className="font-option" style={{ fontFamily: `"${f}"` }} onClick={() => onPick(f)}>
                {f}
                {f === value && <Check size={16} />}
              </button>
            ))}
          </div>
        ))}
        {!sections.length && <p className="empty-note">No fonts match “{query}”.</p>}
      </div>
    </div>
  );
}
