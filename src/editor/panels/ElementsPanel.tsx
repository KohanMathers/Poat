import { useState } from 'react';
import { Search } from 'lucide-react';
import { SHAPE_LIBRARY, shapePreviewPath } from '../../lib/shapes';
import { createLine, createShape } from '../../lib/elements';
import type { LineElement } from '../../lib/types';
import { addElements, useEditor } from '../store';

const LINES: { label: string; variant: Partial<Pick<LineElement, 'dash' | 'startArrow' | 'endArrow'>>; dash?: string; start?: boolean; end?: boolean }[] = [
  { label: 'Line', variant: {} },
  { label: 'Dashed line', variant: { dash: 'dashed' }, dash: '8 5' },
  { label: 'Dotted line', variant: { dash: 'dotted' }, dash: '0.1 6' },
  { label: 'Arrow', variant: { endArrow: true }, end: true },
  { label: 'Double arrow', variant: { startArrow: true, endArrow: true }, start: true, end: true },
];

export function ElementsPanel() {
  const [query, setQuery] = useState('');
  const q = query.trim().toLowerCase();
  const shapes = SHAPE_LIBRARY.filter((s) => !q || s.label.toLowerCase().includes(q));
  const lines = LINES.filter((l) => !q || l.label.toLowerCase().includes(q) || 'line'.includes(q));

  const page = () => {
    const s = useEditor.getState();
    return { width: s.width, height: s.height };
  };

  return (
    <div className="panel">
      <div className="search-field">
        <Search size={16} />
        <input placeholder="Search shapes and lines" value={query} onChange={(e) => setQuery(e.target.value)} />
      </div>
      <div className="panel__scroll">
        {lines.length > 0 && (
          <section className="panel-section">
            <h3>Lines</h3>
            <div className="element-grid">
              {lines.map((l, i) => (
                <button
                  key={l.label}
                  type="button"
                  className="element-tile"
                  data-tip={l.label}
                  onClick={() => addElements([createLine(page(), l.variant)])}
                >
                  <svg viewBox="0 0 64 64" width="56" height="56">
                    <defs>
                      <marker id={`ah-${i}`} viewBox="0 0 10 10" refX="5" refY="5" markerWidth="4" markerHeight="4" orient="auto-start-reverse">
                        <path d="M0 0 L10 5 L0 10 z" fill="#1f1f23" />
                      </marker>
                    </defs>
                    <line
                      x1="10"
                      y1="32"
                      x2="54"
                      y2="32"
                      stroke="#1f1f23"
                      strokeWidth="3"
                      strokeLinecap={l.variant.dash === 'dotted' ? 'round' : 'butt'}
                      strokeDasharray={l.dash}
                      markerStart={l.start ? `url(#ah-${i})` : undefined}
                      markerEnd={l.end ? `url(#ah-${i})` : undefined}
                    />
                  </svg>
                </button>
              ))}
            </div>
          </section>
        )}

        {shapes.length > 0 && (
          <section className="panel-section">
            <h3>Shapes</h3>
            <div className="element-grid">
              {shapes.map((s) => (
                <button
                  key={s.kind}
                  type="button"
                  className="element-tile"
                  data-tip={s.label}
                  onClick={() => addElements([createShape(page(), s.kind)])}
                >
                  <svg viewBox="-4 -4 108 108" width="52" height="52">
                    <path d={shapePreviewPath(s.kind)} fill="#c4c4c4" />
                  </svg>
                </button>
              ))}
            </div>
          </section>
        )}

        {!shapes.length && !lines.length && <p className="empty-note">Nothing matches “{query}”.</p>}
      </div>
    </div>
  );
}
