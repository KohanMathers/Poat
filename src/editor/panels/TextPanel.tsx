import { useEffect } from 'react';
import { Type } from 'lucide-react';
import { createText, uid, type TextStyle } from '../../lib/elements';
import { loadFont, webFontStylesheet } from '../../lib/fonts';
import type { TextElement } from '../../lib/types';
import { useAssets } from '../assets';
import { addElements, startEditing, useEditor } from '../store';

interface Combo {
  name: string;
  heading: { font: string; text: string; bold?: boolean; italic?: boolean; uppercase?: boolean; spacing?: number };
  body: { font: string; text: string };
}

const COMBOS: Combo[] = [
  { name: 'Editorial', heading: { font: 'Playfair Display', text: 'The Weekend Edition', bold: true }, body: { font: 'Lato', text: 'Stories worth slowing down for' } },
  { name: 'Bold', heading: { font: 'Anton', text: 'GAME DAY', uppercase: true, spacing: 20 }, body: { font: 'Roboto', text: 'Saturday · 2 PM · Riverside Field' } },
  { name: 'Studio', heading: { font: 'Space Grotesk', text: 'Studio Notes', bold: true }, body: { font: 'Space Mono', text: 'vol. 04 / process & sketches' } },
  { name: 'Soft', heading: { font: 'Fraunces', text: 'Hello, autumn', italic: true }, body: { font: 'DM Sans', text: 'Recipes for the colder months' } },
  { name: 'Script', heading: { font: 'Pacifico', text: 'Save the date' }, body: { font: 'Montserrat', text: 'JUNE 14 · LISBON' } },
  { name: 'Clean', heading: { font: 'Archivo Black', text: 'Launch week' }, body: { font: 'Inter', text: 'Five days of small, useful updates' } },
];

const STYLES: { style: TextStyle; label: string; className: string }[] = [
  { style: 'heading', label: 'Add a heading', className: 'text-style--heading' },
  { style: 'subheading', label: 'Add a subheading', className: 'text-style--sub' },
  { style: 'body', label: 'Add a little bit of body text', className: 'text-style--body' },
];

export function TextPanel() {
  const brand = useAssets((s) => s.brand);

  useEffect(() => {
    new Set(COMBOS.flatMap((c) => [c.heading.font, c.body.font])).forEach(webFontStylesheet);
  }, []);

  const size = () => {
    const s = useEditor.getState();
    return { width: s.width, height: s.height };
  };

  function add(style: TextStyle, overrides: Partial<TextElement> = {}) {
    if (overrides.fontFamily) loadFont(overrides.fontFamily);
    const el = createText(size(), style, overrides);
    addElements([el]);
    if (style === 'plain') startEditing(el.id);
  }

  function addCombo(c: Combo) {
    const page = size();
    const groupId = uid();
    loadFont(c.heading.font);
    loadFont(c.body.font);
    const heading = createText(page, 'heading', {
      text: c.heading.text,
      fontFamily: c.heading.font,
      bold: !!c.heading.bold,
      italic: !!c.heading.italic,
      uppercase: !!c.heading.uppercase,
      groupId,
    });
    heading.letterSpacing = ((c.heading.spacing ?? 0) * heading.fontSize) / 1000;
    heading.width = page.width * 0.7;
    heading.x = (page.width - heading.width) / 2;
    const body = createText(page, 'body', { text: c.body.text, fontFamily: c.body.font, groupId });
    body.width = heading.width;
    body.x = heading.x;
    heading.y = page.height / 2 - heading.fontSize * 1.2;
    body.y = heading.y + heading.fontSize * 1.35;
    addElements([heading, body]);
  }

  return (
    <div className="panel">
      <button type="button" className="btn btn--primary btn--block" onClick={() => add('plain')}>
        <Type size={18} /> Add a text box
      </button>
      <div className="panel__scroll">
        {(brand.heading || brand.body) && (
          <section className="panel-section">
            <h3>Brand fonts</h3>
            {brand.heading && (
              <button type="button" className="text-style text-style--heading" style={{ fontFamily: `"${brand.heading}"` }} onClick={() => add('heading', { fontFamily: brand.heading! })}>
                Heading
              </button>
            )}
            {brand.body && (
              <button type="button" className="text-style text-style--body" style={{ fontFamily: `"${brand.body}"` }} onClick={() => add('body', { fontFamily: brand.body!, text: 'Body text' })}>
                Body text
              </button>
            )}
          </section>
        )}

        <section className="panel-section">
          <h3>Default text styles</h3>
          {STYLES.map((s) => (
            <button key={s.style} type="button" className={`text-style ${s.className}`} onClick={() => add(s.style)}>
              {s.label}
            </button>
          ))}
        </section>

        <section className="panel-section">
          <h3>Font combinations</h3>
          <div className="combo-grid">
            {COMBOS.map((c) => (
              <button key={c.name} type="button" className="combo" onClick={() => addCombo(c)}>
                <span
                  className="combo__heading"
                  style={{
                    fontFamily: `"${c.heading.font}"`,
                    fontWeight: c.heading.bold ? 700 : 400,
                    fontStyle: c.heading.italic ? 'italic' : 'normal',
                    letterSpacing: c.heading.spacing ? `${c.heading.spacing / 1000}em` : undefined,
                  }}
                >
                  {c.heading.text}
                </span>
                <span className="combo__body" style={{ fontFamily: `"${c.body.font}"` }}>
                  {c.body.text}
                </span>
              </button>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
