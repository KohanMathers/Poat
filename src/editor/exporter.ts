import type Konva from 'konva';
import { getStage } from './canvas/PageCanvas';
import { loadImage } from './canvas/useImage';
import { modelsIdle } from './canvas/model3d';
import { loadFonts } from '../lib/fonts';
import { useEditor, stopEditing } from './store';

export type ExportFormat = 'png' | 'jpg' | 'pdf';

export interface ExportOptions {
  format: ExportFormat;
  scale: number;
  pageIds: string[];
  transparent: boolean;
  quality: number;
}

const nextFrame = () => new Promise((r) => requestAnimationFrame(() => r(null)));

async function settle(pageIds: string[]) {
  const { pages } = useEditor.getState();
  const chosen = pages.filter((p) => pageIds.includes(p.id));
  const fonts = chosen.flatMap((p) => p.elements.flatMap((el) => (el.type === 'text' ? [el.fontFamily] : [])));
  const images = chosen.flatMap((p) => p.elements.flatMap((el) => (el.type === 'image' ? [el.src] : [])));
  await Promise.all([loadFonts(fonts), ...images.map((src) => loadImage(src).catch(() => null))]);
  await nextFrame();
  await modelsIdle();
  await nextFrame();
  await nextFrame();
}

function renderStage(stage: Konva.Stage, opts: { pixelRatio: number; mimeType: string; quality?: number; transparent?: boolean }) {
  const ui = stage.findOne('.ui');
  const bg = stage.findOne('.background');
  ui?.hide();
  if (opts.transparent) bg?.hide();
  try {
    return stage.toDataURL({ pixelRatio: opts.pixelRatio, mimeType: opts.mimeType, quality: opts.quality });
  } finally {
    ui?.show();
    bg?.show();
    stage.batchDraw();
  }
}

function download(url: string, filename: string) {
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
}

function safeName(title: string) {
  return title.replace(/[\\/:*?"<>|]+/g, '').trim() || 'design';
}

export async function exportDesign(opts: ExportOptions) {
  stopEditing();
  await settle(opts.pageIds);
  const { width, height, zoom, title, pages } = useEditor.getState();
  const ordered = pages.filter((p) => opts.pageIds.includes(p.id));
  const pixelRatio = opts.scale / zoom;
  const name = safeName(title);

  if (opts.format === 'pdf') {
    const { jsPDF } = await import('jspdf');
    const orientation = width >= height ? 'landscape' : 'portrait';
    const pdf = new jsPDF({ orientation, unit: 'px', format: [width, height], hotfixes: ['px_scaling'], compress: true });
    ordered.forEach((page, i) => {
      const stage = getStage(page.id);
      if (!stage) return;
      if (i > 0) pdf.addPage([width, height], orientation);
      const data = renderStage(stage, { pixelRatio, mimeType: 'image/jpeg', quality: 0.92 });
      pdf.addImage(data, 'JPEG', 0, 0, width, height, undefined, 'FAST');
    });
    pdf.save(`${name}.pdf`);
    return;
  }

  const mimeType = opts.format === 'png' ? 'image/png' : 'image/jpeg';
  ordered.forEach((page, i) => {
    const stage = getStage(page.id);
    if (!stage) return;
    const data = renderStage(stage, {
      pixelRatio,
      mimeType,
      quality: opts.quality,
      transparent: opts.format === 'png' && opts.transparent,
    });
    const suffix = ordered.length > 1 ? `-${pages.indexOf(page) + 1}` : '';
    setTimeout(() => download(data, `${name}${suffix}.${opts.format}`), i * 250);
  });
}

export function renderThumbnail(): string | null {
  const { pages, width, height, zoom } = useEditor.getState();
  const stage = pages[0] && getStage(pages[0].id);
  if (!stage) return null;
  const pixelRatio = 480 / Math.max(width, height) / zoom;
  try {
    return renderStage(stage, { pixelRatio, mimeType: 'image/jpeg', quality: 0.8 });
  } catch {
    return null;
  }
}
