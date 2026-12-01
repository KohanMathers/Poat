import { useEffect, useMemo, useState } from 'react';
import { api } from '../lib/api';
import { normalizeDoc } from '../lib/elements';
import { setCustomFonts } from '../lib/fonts';
import type { SharedDesign } from '../lib/types';
import { PagePreview } from '../editor/canvas/PagePreview';
import { Logo } from '../ui/Logo';

export function SharedView({ shareId }: { shareId: string }) {
  const [design, setDesign] = useState<SharedDesign | null>(null);
  const [error, setError] = useState('');
  const [viewport, setViewport] = useState(() => ({ w: innerWidth, h: innerHeight }));

  useEffect(() => {
    api.shared(shareId).then(
      (d) => {
        setCustomFonts(d.fonts);
        setDesign({ ...d, doc: normalizeDoc(d.doc) });
        document.title = `${d.title} · Poat`;
      },
      (err) => setError((err as Error).message),
    );
    const onResize = () => setViewport({ w: innerWidth, h: innerHeight });
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, [shareId]);

  const size = useMemo(() => {
    if (!design) return 0;
    const maxW = Math.min(viewport.w - 48, 1400);
    const maxH = viewport.h - 140;
    return Math.max(120, Math.min(maxW, (maxH * design.width) / design.height));
  }, [design, viewport]);

  return (
    <div className="shared">
      <header className="shared__top">
        <a href="/" className="shared__logo">
          <Logo size={26} />
        </a>
        {design && (
          <div className="shared__title">
            <h1 className="display">{design.title}</h1>
            <span className="muted small">
              {design.doc.pages.length} {design.doc.pages.length === 1 ? 'page' : 'pages'} · view only
            </span>
          </div>
        )}
      </header>

      {error && (
        <div className="screen-message">
          <p>{error}</p>
          <p className="muted small">The owner may have turned sharing off.</p>
        </div>
      )}
      {!design && !error && <div className="screen-message">Loading…</div>}

      {design && (
        <main className="shared__pages">
          {design.doc.pages.map((page, i) => (
            <figure key={page.id} className="shared__page">
              <div className="shared__canvas">
                <PagePreview page={page} width={design.width} height={design.height} size={size} />
              </div>
              {design.doc.pages.length > 1 && (
                <figcaption>
                  <span className="display">{String(i + 1).padStart(2, '0')}</span>
                  {page.title}
                </figcaption>
              )}
            </figure>
          ))}
        </main>
      )}
    </div>
  );
}
