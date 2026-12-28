import { useEffect, useRef, type DragEvent } from 'react';
import { ChevronDown, ChevronUp, Copy, FilePlus2, Plus, Trash2 } from 'lucide-react';
import { createImage, createModel } from '../lib/elements';
import { isModelFile } from '../lib/models';
import type { Page } from '../lib/types';
import { PageCanvas } from './canvas/PageCanvas';
import { TextEditor } from './TextEditor';
import { uploadImage, uploadModel } from './assets';
import {
  addElements,
  addPage,
  clearSelection,
  deletePage,
  duplicatePage,
  movePage,
  setActivePage,
  setZoom,
  updatePage,
  useEditor,
} from './store';
import { IconButton } from '../ui/IconButton';

let workspaceEl: HTMLDivElement | null = null;

const PAGE_SIDES = 12 + 64 + 64 + 12 + 8;

export function fitZoom() {
  const { width, height } = useEditor.getState();
  const list = workspaceEl?.querySelector<HTMLElement>('.page-list');
  if (!workspaceEl || !list) return 0.5;
  const cs = getComputedStyle(list);
  const left = parseFloat(cs.getPropertyValue('--canvas-left'));
  const right = parseFloat(cs.getPropertyValue('--canvas-right'));
  const w = workspaceEl.clientWidth - left - right - PAGE_SIDES;
  const h = workspaceEl.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom) - 24;
  return Math.max(0.05, Math.min(w / width, h / height, 2));
}

export function zoomToFit() {
  setZoom(fitZoom());
}

export const IMAGE_DRAG_TYPE = 'application/x-poat-image';
export const MODEL_DRAG_TYPE = 'application/x-poat-model';

export function Workspace() {
  const pages = useEditor((s) => s.pages);
  const width = useEditor((s) => s.width);
  const height = useEditor((s) => s.height);
  const zoom = useEditor((s) => s.zoom);
  const activePageId = useEditor((s) => s.activePageId);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    workspaceEl = ref.current;
    zoomToFit();
    const el = ref.current!;
    const onWheel = (e: WheelEvent) => {
      if (!e.ctrlKey && !e.metaKey) return;
      e.preventDefault();
      const z = useEditor.getState().zoom;
      setZoom(z * Math.exp(-e.deltaY * 0.0025));
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => {
      el.removeEventListener('wheel', onWheel);
      workspaceEl = null;
    };
  }, []);

  useEffect(() => {
    zoomToFit();
  }, [width, height]);

  useEffect(
    () =>
      useEditor.subscribe((s, prev) => {
        if (s.panel === prev.panel) return;
        const wasFit = Math.abs(s.zoom - fitZoom()) < 0.01;
        if (wasFit) requestAnimationFrame(() => requestAnimationFrame(zoomToFit));
      }),
    [],
  );

  useEffect(() => {
    document.getElementById(`page-${activePageId}`)?.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'smooth' });
  }, [activePageId, pages.length]);

  return (
    <div
      ref={ref}
      className="workspace"
      onPointerDown={(e) => {
        if (e.target === e.currentTarget || (e.target as HTMLElement).classList.contains('page-list')) clearSelection();
      }}
    >
      <div className="page-list">
        {pages.map((page, i) => (
          <PageFrame
            key={page.id}
            page={page}
            index={i}
            count={pages.length}
            width={width}
            height={height}
            zoom={zoom}
            active={page.id === activePageId}
          />
        ))}
        <button className="add-page" style={{ width: Math.max(width * zoom, 240) }} onClick={() => addPage()}>
          <Plus size={18} /> New page
        </button>
      </div>
    </div>
  );
}

interface FrameProps {
  page: Page;
  index: number;
  count: number;
  width: number;
  height: number;
  zoom: number;
  active: boolean;
}

function PageFrame({ page, index, count, width, height, zoom, active }: FrameProps) {
  const editingId = useEditor((s) => s.editingId);
  const editing = editingId ? page.elements.find((el) => el.id === editingId) : undefined;

  async function onDrop(e: DragEvent<HTMLDivElement>) {
    e.preventDefault();
    const rect = e.currentTarget.getBoundingClientRect();
    const at = { x: (e.clientX - rect.left) / zoom, y: (e.clientY - rect.top) / zoom };
    const model = e.dataTransfer.getData(MODEL_DRAG_TYPE);
    if (model) {
      const { src, color } = JSON.parse(model);
      addElements([createModel({ width, height }, src, color, at)], page.id);
      return;
    }
    const dragged = e.dataTransfer.getData(IMAGE_DRAG_TYPE);
    if (dragged) {
      const { url, width: w, height: h } = JSON.parse(dragged);
      addElements([createImage({ width, height }, url, w, h, at)], page.id);
      return;
    }
    for (const file of e.dataTransfer.files) {
      if (isModelFile(file)) {
        const up = await uploadModel(file);
        addElements([createModel({ width, height }, up.url, undefined, at)], page.id);
      } else if (file.type.startsWith('image/')) {
        const up = await uploadImage(file);
        addElements([createImage({ width, height }, up.url, up.width ?? 512, up.height ?? 512, at)], page.id);
      }
    }
  }

  return (
    <section className={`page-frame${active ? ' is-active' : ''}`} id={`page-${page.id}`}>
      <div className="page-gutter">
        <span className="page-num">{String(index + 1).padStart(2, '0')}</span>
        <input
          className="page-title"
          value={page.title}
          title={page.title || undefined}
          size={Math.max(6, page.title.length + 1)}
          placeholder="Title"
          aria-label={`Page ${index + 1} title`}
          onFocus={() => setActivePage(page.id)}
          onChange={(e) => updatePage(page.id, { title: e.target.value }, `title:${page.id}`)}
        />
      </div>
      <div
        className="page"
        style={{ width: width * zoom, height: height * zoom }}
        onDragOver={(e) => {
          e.preventDefault();
          e.dataTransfer.dropEffect = 'copy';
        }}
        onDrop={onDrop}
      >
        <PageCanvas page={page} width={width} height={height} zoom={zoom} active={active} />
        {editing?.type === 'text' && <TextEditor el={editing} zoom={zoom} />}
      </div>
      <div className="page-tools">
        <IconButton label="Move up" size="sm" tipBelow={false} disabled={index === 0} onClick={() => movePage(page.id, -1)}>
          <ChevronUp size={16} />
        </IconButton>
        <IconButton label="Move down" size="sm" tipBelow={false} disabled={index === count - 1} onClick={() => movePage(page.id, 1)}>
          <ChevronDown size={16} />
        </IconButton>
        <IconButton label="Duplicate page" size="sm" tipBelow={false} onClick={() => duplicatePage(page.id)}>
          <Copy size={15} />
        </IconButton>
        <IconButton label="Add page after" size="sm" tipBelow={false} onClick={() => addPage(page.id)}>
          <FilePlus2 size={15} />
        </IconButton>
        <IconButton label={count > 1 ? 'Delete page' : 'Clear page'} size="sm" tipBelow={false} onClick={() => deletePage(page.id)}>
          <Trash2 size={15} />
        </IconButton>
      </div>
    </section>
  );
}
