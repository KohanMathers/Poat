import { useRef, useState } from 'react';
import { Plus, Trash2, Upload as UploadIcon, X } from 'lucide-react';
import { FontPicker } from '../../ui/FontPicker';
import { deleteFont, saveBrand, uploadFont, uploadImage, useAssets } from '../assets';
import { addUploadToPage } from './UploadsPanel';
import { selectedElements, updateSelection } from '../store';
import { loadImage } from '../canvas/useImage';

export function BrandPanel() {
  const brand = useAssets((s) => s.brand);
  const fonts = useAssets((s) => s.fonts);
  const [newColor, setNewColor] = useState('#7c5cff');
  const [error, setError] = useState('');
  const fontInput = useRef<HTMLInputElement>(null);
  const logoInput = useRef<HTMLInputElement>(null);

  function applyColor(color: string) {
    const els = selectedElements();
    if (!els.length) return;
    updateSelection((el) => {
      if (el.type === 'text' || el.type === 'shape') return { fill: color };
      if (el.type === 'line') return { stroke: color };
      return {};
    });
  }

  return (
    <div className="panel">
      <div className="panel__scroll">
        <section className="panel-section">
          <h3>Colours</h3>
          <p className="muted small">Click a colour to apply it to what’s selected. These also appear in every colour picker.</p>
          <div className="brand-swatches">
            {brand.colors.map((c) => (
              <div key={c} className="brand-swatch">
                <button type="button" className="swatch swatch--lg" style={{ background: c }} title={c.toUpperCase()} onClick={() => applyColor(c)} />
                <button
                  type="button"
                  className="brand-swatch__remove"
                  aria-label={`Remove ${c}`}
                  onClick={() => saveBrand({ colors: brand.colors.filter((x) => x !== c) })}
                >
                  <X size={12} />
                </button>
              </div>
            ))}
            <label className="swatch swatch--lg swatch--picker" title="Add a colour">
              <Plus size={18} />
              <input
                type="color"
                value={newColor}
                onChange={(e) => setNewColor(e.target.value)}
                onBlur={() => !brand.colors.includes(newColor) && saveBrand({ colors: [...brand.colors, newColor] })}
              />
            </label>
          </div>
        </section>

        <section className="panel-section">
          <h3>Fonts</h3>
          <div className="brand-font-row">
            <span>Heading</span>
            <FontPicker value={brand.heading ?? 'Choose a font'} onChange={(heading) => saveBrand({ heading })} />
          </div>
          <div className="brand-font-row">
            <span>Body</span>
            <FontPicker value={brand.body ?? 'Choose a font'} onChange={(body) => saveBrand({ body })} />
          </div>

          <h4 className="subhead">Uploaded fonts</h4>
          {fonts.map((f) => (
            <div key={f.id} className="list-row">
              <span style={{ fontFamily: `"${f.family}"` }}>{f.family}</span>
              <button type="button" className="icon-btn icon-btn--sm" aria-label={`Delete ${f.family}`} onClick={() => deleteFont(f.id)}>
                <Trash2 size={14} />
              </button>
            </div>
          ))}
          <button type="button" className="btn btn--block" onClick={() => fontInput.current?.click()}>
            <UploadIcon size={16} /> Upload a font
          </button>
          <input
            ref={fontInput}
            type="file"
            accept=".ttf,.otf,.woff,.woff2"
            hidden
            onChange={async (e) => {
              const file = e.target.files?.[0];
              e.target.value = '';
              if (!file) return;
              setError('');
              try {
                await uploadFont(file);
              } catch (err) {
                setError((err as Error).message);
              }
            }}
          />
        </section>

        <section className="panel-section">
          <h3>Logos</h3>
          <div className="logo-grid">
            {brand.logos.map((url) => (
              <div key={url} className="logo-tile">
                <button
                  type="button"
                  onClick={async () => {
                    const img = await loadImage(url);
                    addUploadToPage({ url, width: img.naturalWidth, height: img.naturalHeight });
                  }}
                >
                  <img src={url} alt="" />
                </button>
                <button
                  type="button"
                  className="brand-swatch__remove"
                  aria-label="Remove logo"
                  onClick={() => saveBrand({ logos: brand.logos.filter((l) => l !== url) })}
                >
                  <X size={12} />
                </button>
              </div>
            ))}
            <button type="button" className="logo-tile logo-tile--add" onClick={() => logoInput.current?.click()}>
              <Plus size={20} />
              Add logo
            </button>
          </div>
          <input
            ref={logoInput}
            type="file"
            accept="image/*"
            hidden
            onChange={async (e) => {
              const file = e.target.files?.[0];
              e.target.value = '';
              if (!file) return;
              setError('');
              try {
                const up = await uploadImage(file);
                await saveBrand({ logos: [...brand.logos, up.url] });
              } catch (err) {
                setError((err as Error).message);
              }
            }}
          />
        </section>
        {error && <p className="form-error">{error}</p>}
      </div>
    </div>
  );
}
