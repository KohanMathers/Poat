import { useEffect, useMemo, useState } from 'react';
import { Copy, MoreHorizontal, Pencil, Plus, Search, Trash2 } from 'lucide-react';
import { useSession } from '../lib/session';
import { api } from '../lib/api';
import { navigate } from '../lib/router';
import { describeSize, presetById, type SizePreset } from '../lib/presets';
import { timeAgo } from '../lib/time';
import type { DesignSummary, Template } from '../lib/types';
import { Logo } from '../ui/Logo';
import { MenuItem, Popover } from '../ui/Popover';
import { UserMenu } from '../ui/UserMenu';
import { Dialog } from '../ui/Dialog';
import { PagePreview } from '../editor/canvas/PagePreview';
import { useTemplates } from '../editor/panels/TemplatesPanel';
import { BrandPanel } from '../editor/panels/BrandPanel';
import { loadAssets } from '../editor/assets';
import { CreateMenu } from './CreateMenu';
import { createBlank, createFromTemplate } from './create';

type Section = 'home' | 'projects' | 'templates' | 'brand';

const NAV: { id: Section; label: string; href: string }[] = [
  { id: 'home', label: 'Home', href: '/' },
  { id: 'projects', label: 'Projects', href: '/projects' },
  { id: 'templates', label: 'Templates', href: '/templates' },
  { id: 'brand', label: 'Brand', href: '/brand' },
];

const SHELF = ['ig-post', 'story', 'presentation', 'yt-thumb', 'a4', 'poster', 'logo', 'business-card'];

export function Home({ section }: { section: Section }) {
  const [designs, setDesigns] = useState<DesignSummary[] | null>(null);
  const [query, setQuery] = useState('');
  const [creating, setCreating] = useState(() => new URLSearchParams(location.search).has('new'));

  useEffect(() => {
    api.listDesigns().then(setDesigns);
    loadAssets();
  }, []);

  return (
    <div className="home">
      <header className="home-top">
        <a
          href="/"
          className="home-top__logo"
          onClick={(e) => {
            e.preventDefault();
            navigate('/');
          }}
        >
          <Logo size={30} />
        </a>
        <nav className="tabs">
          {NAV.map(({ id, label, href }) => (
            <a
              key={id}
              href={href}
              className={`tabs__item${section === id ? ' is-active' : ''}`}
              onClick={(e) => {
                e.preventDefault();
                navigate(href);
              }}
            >
              {label}
            </a>
          ))}
        </nav>
        <div className="home-top__right">
          <div className="search-field">
            <Search size={16} />
            <input placeholder="Search" value={query} onChange={(e) => setQuery(e.target.value)} />
          </div>
          <Popover
            align="end"
            className="create-popover"
            trigger={({ toggle, ref }) => (
              <button ref={ref} className="btn btn--pop" onClick={toggle}>
                <Plus size={17} /> New design
              </button>
            )}
          >
            <CreateMenu />
          </Popover>
          <UserMenu />
        </div>
      </header>

      <main className="home-content">
        <div className="home-inner">
        {section === 'home' && <HomeSection designs={designs} query={query} setDesigns={setDesigns} onCustom={() => setCreating(true)} />}
        {section === 'projects' && <ProjectsSection designs={designs} query={query} setDesigns={setDesigns} />}
        {section === 'templates' && <TemplatesSection query={query} />}
        {section === 'brand' && <BrandSection />}
        </div>
      </main>

      {creating && (
        <Dialog title="New design" onClose={() => (setCreating(false), navigate('/', true))} width={420}>
          <CreateMenu />
        </Dialog>
      )}
    </div>
  );
}

function greeting(name: string) {
  const h = new Date().getHours();
  const part = h < 5 ? 'Late night' : h < 12 ? 'Morning' : h < 18 ? 'Afternoon' : 'Evening';
  return `${part}, ${name.split(/\s+/)[0]}.`;
}

type DesignsProps = {
  designs: DesignSummary[] | null;
  query: string;
  setDesigns: (fn: (d: DesignSummary[] | null) => DesignSummary[] | null) => void;
};

function useFiltered(designs: DesignSummary[] | null, query: string) {
  return useMemo(() => {
    const q = query.trim().toLowerCase();
    return (designs ?? []).filter((d) => !q || d.title.toLowerCase().includes(q));
  }, [designs, query]);
}

function HomeSection({ designs, query, setDesigns, onCustom }: DesignsProps & { onCustom: () => void }) {
  const filtered = useFiltered(designs, query);
  const templates = useTemplates();
  const user = useSession((s) => s.user);
  const today = new Date().toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' });

  return (
    <>
      <section className="greeting">
        <p className="greeting__date">{today}</p>
        <h1 className="display">
          {greeting(user?.name ?? 'there')} <em>What are we making?</em>
        </h1>
      </section>

      <section className="shelf" aria-label="Start a new design">
        {SHELF.map((id) => {
          const p = presetById(id) as SizePreset;
          const s = 76 / Math.max(p.width, p.height);
          return (
            <button key={id} className="size-card" onClick={() => createBlank(p.width, p.height)}>
              <span className="size-card__stage">
                <span className="size-card__paper" style={{ width: p.width * s, height: p.height * s }} />
              </span>
              <strong>{p.label}</strong>
              <span className="size-card__dims">{p.note ?? `${p.width}×${p.height}`}</span>
            </button>
          );
        })}
        <button className="size-card size-card--custom" onClick={onCustom}>
          <span className="size-card__stage">
            <Plus size={26} />
          </span>
          <strong>Custom size</strong>
          <span className="size-card__dims">any × any</span>
        </button>
      </section>

      <section className="home-section">
        <div className="home-section__head">
          <h2>Recent designs</h2>
          {filtered.length > 8 && (
            <button className="link" onClick={() => navigate('/projects')}>
              See all
            </button>
          )}
        </div>
        <DesignGrid designs={designs && filtered.slice(0, 8)} setDesigns={setDesigns} emptyText={query ? 'No designs match that search.' : undefined} />
      </section>

      {templates && templates.length > 0 && !query && (
        <section className="home-section">
          <div className="home-section__head">
            <h2>Start from a template</h2>
            <button className="link" onClick={() => navigate('/templates')}>
              See all
            </button>
          </div>
          <TemplateRow templates={templates.slice(0, 6)} />
        </section>
      )}
    </>
  );
}

function ProjectsSection({ designs, query, setDesigns }: DesignsProps) {
  const filtered = useFiltered(designs, query);
  return (
    <section className="home-section">
      <h1 className="page-title display">Projects</h1>
      <DesignGrid designs={designs && filtered} setDesigns={setDesigns} emptyText={query ? 'No designs match that search.' : undefined} />
    </section>
  );
}

function TemplatesSection({ query }: { query: string }) {
  const templates = useTemplates();
  const q = query.trim().toLowerCase();
  const groups = useMemo(() => {
    const map = new Map<string, Template[]>();
    for (const t of templates ?? []) {
      if (q && !`${t.title} ${t.category}`.toLowerCase().includes(q)) continue;
      map.set(t.category, [...(map.get(t.category) ?? []), t]);
    }
    return [...map.entries()];
  }, [templates, q]);

  return (
    <section className="home-section">
      <h1 className="page-title display">Templates</h1>
      {!templates && <p className="muted">Loading…</p>}
      {templates && !groups.length && <p className="muted">No templates match that search.</p>}
      {groups.map(([category, list]) => (
        <div key={category} className="template-group">
          <h2>{category}</h2>
          <TemplateRow templates={list} />
        </div>
      ))}
    </section>
  );
}

function BrandSection() {
  return (
    <section className="home-section brand-page">
      <h1 className="page-title display">Brand</h1>
      <p className="muted">Colours, fonts and logos you set here show up in the editor, ready to use.</p>
      <div className="brand-page__card">
        <BrandPanel />
      </div>
    </section>
  );
}

function TemplateRow({ templates }: { templates: Template[] }) {
  return (
    <div className="template-row">
      {templates.map((t) => (
        <button key={t.id} className="home-template" onClick={() => createFromTemplate(t)}>
          <div className="home-template__thumb">
            <PagePreview page={t.doc.pages[0]} width={t.width} height={t.height} size={Math.min(220, (150 * t.width) / t.height)} />
          </div>
          <span className="home-template__title">{t.title}</span>
          <span className="muted small">{t.category}</span>
        </button>
      ))}
    </div>
  );
}

function DesignGrid({
  designs,
  setDesigns,
  emptyText,
}: {
  designs: DesignSummary[] | null;
  setDesigns: DesignsProps['setDesigns'];
  emptyText?: string;
}) {
  const [renaming, setRenaming] = useState<DesignSummary | null>(null);
  const [deleting, setDeleting] = useState<DesignSummary | null>(null);

  if (!designs) return <div className="design-grid design-grid--loading">{Array.from({ length: 4 }, (_, i) => <div key={i} className="design-card__skeleton" />)}</div>;

  if (!designs.length)
    return (
      <div className="empty-state empty-state--wide">
        <p>{emptyText ?? 'You haven’t made anything yet.'}</p>
        {!emptyText && <p className="muted">Pick a size above or start from a template. Your designs will show up here.</p>}
      </div>
    );

  return (
    <>
      <div className="design-grid">
        {designs.map((d) => (
          <div key={d.id} className="design-card">
            <a
              href={`/design/${d.id}`}
              className="design-card__thumb"
              onClick={(e) => {
                e.preventDefault();
                navigate(`/design/${d.id}`);
              }}
            >
              {d.thumbnail ? (
                <img src={d.thumbnail} alt="" />
              ) : (
                <span className="design-card__blank" style={{ aspectRatio: `${d.width} / ${d.height}` }} />
              )}
            </a>
            <div className="design-card__meta">
              <div>
                <span className="design-card__title">{d.title}</span>
                <span className="muted small">
                  {describeSize(d.width, d.height)} · Edited {timeAgo(d.updatedAt)}
                </span>
              </div>
              <Popover
                align="end"
                className="menu"
                trigger={({ toggle, ref }) => (
                  <button ref={ref} className="icon-btn icon-btn--sm design-card__more" aria-label="More options" onClick={toggle}>
                    <MoreHorizontal size={18} />
                  </button>
                )}
              >
                {(close) => (
                  <>
                    <MenuItem icon={<Pencil size={16} />} onClick={() => (close(), setRenaming(d))}>
                      Rename
                    </MenuItem>
                    <MenuItem
                      icon={<Copy size={16} />}
                      onClick={async () => {
                        close();
                        const copy = await api.copyDesign(d.id);
                        setDesigns((list) => (list ? [copy, ...list] : list));
                      }}
                    >
                      Make a copy
                    </MenuItem>
                    <hr />
                    <MenuItem icon={<Trash2 size={16} />} danger onClick={() => (close(), setDeleting(d))}>
                      Delete
                    </MenuItem>
                  </>
                )}
              </Popover>
            </div>
          </div>
        ))}
      </div>

      {renaming && (
        <RenameDialog
          design={renaming}
          onClose={() => setRenaming(null)}
          onSave={async (title) => {
            await api.updateDesign(renaming.id, { title });
            setDesigns((list) => list?.map((x) => (x.id === renaming.id ? { ...x, title } : x)) ?? null);
            setRenaming(null);
          }}
        />
      )}
      {deleting && (
        <Dialog title="Delete this design?" onClose={() => setDeleting(null)} width={400}>
          <div className="dialog__body">
            <p>
              “{deleting.title}” will be deleted for good. This can’t be undone.
            </p>
          </div>
          <footer className="dialog__footer">
            <button className="btn" onClick={() => setDeleting(null)}>
              Cancel
            </button>
            <button
              className="btn btn--danger"
              onClick={async () => {
                await api.deleteDesign(deleting.id);
                setDesigns((list) => list?.filter((x) => x.id !== deleting.id) ?? null);
                setDeleting(null);
              }}
            >
              Delete
            </button>
          </footer>
        </Dialog>
      )}
    </>
  );
}

function RenameDialog({ design, onClose, onSave }: { design: DesignSummary; onClose: () => void; onSave: (t: string) => void }) {
  const [title, setTitle] = useState(design.title);
  return (
    <Dialog title="Rename design" onClose={onClose} width={400}>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          onSave(title.trim() || 'Untitled design');
        }}
      >
        <div className="dialog__body">
          <input className="text-input" autoFocus value={title} onChange={(e) => setTitle(e.target.value)} />
        </div>
        <footer className="dialog__footer">
          <button type="button" className="btn" onClick={onClose}>
            Cancel
          </button>
          <button className="btn btn--primary">Save</button>
        </footer>
      </form>
    </Dialog>
  );
}
