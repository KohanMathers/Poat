import { Box, CloudUpload, Layers, LayoutTemplate, Palette, Shapes, Type, X } from 'lucide-react';
import type { ComponentType } from 'react';
import { setPanel, togglePanel, useEditor, type PanelId } from './store';
import { TemplatesPanel } from './panels/TemplatesPanel';
import { ElementsPanel } from './panels/ElementsPanel';
import { TextPanel } from './panels/TextPanel';
import { UploadsPanel } from './panels/UploadsPanel';
import { BrandPanel } from './panels/BrandPanel';
import { LayersPanel } from './panels/LayersPanel';
import { ModelsPanel } from './panels/ModelsPanel';

const ITEMS: { id: PanelId; label: string; title: string; icon: ComponentType<{ size?: number; strokeWidth?: number }>; panel: ComponentType }[] = [
  { id: 'templates', label: 'Templates', title: 'Templates', icon: LayoutTemplate, panel: TemplatesPanel },
  { id: 'elements', label: 'Shapes', title: 'Shapes & lines', icon: Shapes, panel: ElementsPanel },
  { id: 'text', label: 'Text', title: 'Text', icon: Type, panel: TextPanel },
  { id: 'models', label: '3D', title: '3D', icon: Box, panel: ModelsPanel },
  { id: 'uploads', label: 'Uploads', title: 'Your uploads', icon: CloudUpload, panel: UploadsPanel },
  { id: 'brand', label: 'Brand', title: 'Brand kit', icon: Palette, panel: BrandPanel },
  { id: 'layers', label: 'Layers', title: 'Layers', icon: Layers, panel: LayersPanel },
];

export function SidePanel() {
  const panel = useEditor((s) => s.panel);
  const current = ITEMS.find((i) => i.id === panel);
  const Panel = current?.panel;

  return (
    <>
      <nav className="dock" aria-label="Tools">
        {ITEMS.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            type="button"
            className={`dock__item${panel === id ? ' is-active' : ''}`}
            aria-label={label}
            aria-pressed={panel === id}
            data-tip={label}
            data-tip-pos="right"
            onClick={() => togglePanel(id)}
          >
            <Icon size={21} strokeWidth={1.75} />
          </button>
        ))}
      </nav>
      {Panel && (
        <aside className="drawer" aria-label={current.title}>
          <header className="drawer__head">
            <h2 className="display">{current.title}</h2>
            <button type="button" className="icon-btn icon-btn--sm" aria-label="Close panel" onClick={() => setPanel(null)}>
              <X size={17} />
            </button>
          </header>
          <Panel />
        </aside>
      )}
    </>
  );
}
