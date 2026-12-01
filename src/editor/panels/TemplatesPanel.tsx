import { useEffect, useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import { api } from '../../lib/api';
import { normalizeDoc } from '../../lib/elements';
import type { Template } from '../../lib/types';
import { PagePreview } from '../canvas/PagePreview';
import { applyTemplate, useEditor } from '../store';

let cache: Template[] | null = null;

export function useTemplates() {
  const [templates, setTemplates] = useState<Template[] | null>(cache);
  useEffect(() => {
    if (cache) return;
    api.templates().then((list) => {
      const t = list.map((x) => ({ ...x, doc: normalizeDoc(x.doc) }));
      cache = t;
      setTemplates(t);
    });
  }, []);
  return templates;
}

export function TemplatesPanel() {
  const templates = useTemplates();
  const width = useEditor((s) => s.width);
  const height = useEditor((s) => s.height);
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('All');

  const ratio = width / height;
  const categories = useMemo(() => ['All', ...new Set((templates ?? []).map((t) => t.category))], [templates]);

  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    return (templates ?? [])
      .filter((t) => category === 'All' || t.category === category)
      .filter((t) => !q || `${t.title} ${t.category}`.toLowerCase().includes(q))
      .sort((a, b) => Math.abs(a.width / a.height - ratio) - Math.abs(b.width / b.height - ratio));
  }, [templates, query, category, ratio]);

  return (
    <div className="panel">
      <div className="search-field">
        <Search size={16} />
        <input placeholder="Search templates" value={query} onChange={(e) => setQuery(e.target.value)} />
      </div>
      <div className="chips">
        {categories.map((c) => (
          <button key={c} type="button" className={`chip${c === category ? ' is-active' : ''}`} onClick={() => setCategory(c)}>
            {c}
          </button>
        ))}
      </div>
      <div className="panel__scroll">
        {!templates && <p className="empty-note">Loading templates…</p>}
        {templates && !shown.length && <p className="empty-note">No templates match that search.</p>}
        <div className="template-grid">
          {shown.map((t) => (
            <button key={t.id} type="button" className="template-card" onClick={() => applyTemplate(t)} title={t.title}>
              <div className="template-card__thumb">
                <PagePreview page={t.doc.pages[0]} width={t.width} height={t.height} size={140} />
                {t.doc.pages.length > 1 && <span className="badge">{t.doc.pages.length} pages</span>}
              </div>
              <span className="template-card__title">{t.title}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
