import type {
  DesignDoc,
  DesignElement,
  ImageElement,
  LineElement,
  ModelElement,
  Page,
  ShapeElement,
  ShapeKind,
  TextElement,
} from './types';

export function uid() {
  return Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
}

export function newPage(background = '#ffffff'): Page {
  return { id: uid(), title: '', background, elements: [] };
}

export function newDoc(): DesignDoc {
  return { version: 1, pages: [newPage()] };
}

type Size = { width: number; height: number };

export type TextStyle = 'heading' | 'subheading' | 'body' | 'plain';

export function createText(page: Size, style: TextStyle, overrides: Partial<TextElement> = {}): TextElement {
  const base = Math.min(page.width, page.height);
  const presets: Record<TextStyle, { text: string; size: number; bold: boolean }> = {
    heading: { text: 'Add a heading', size: Math.round(base * 0.075), bold: true },
    subheading: { text: 'Add a subheading', size: Math.round(base * 0.045), bold: true },
    body: { text: 'Add a little bit of body text', size: Math.round(base * 0.026), bold: false },
    plain: { text: 'Your text here', size: Math.round(base * 0.035), bold: false },
  };
  const p = presets[style];
  const fontSize = Math.max(p.size, 12);
  const width = Math.min(page.width * 0.8, p.text.length * fontSize * 0.62);
  return {
    id: uid(),
    type: 'text',
    x: (page.width - width) / 2,
    y: page.height / 2 - fontSize * 0.6,
    width,
    height: fontSize * 1.2,
    rotation: 0,
    opacity: 1,
    text: p.text,
    fontFamily: 'Inter',
    fontSize,
    bold: p.bold,
    italic: false,
    underline: false,
    strike: false,
    uppercase: false,
    align: 'center',
    fill: '#000000',
    lineHeight: 1.2,
    letterSpacing: 0,
    ...overrides,
  };
}

export function createShape(page: Size, shape: ShapeKind, fill = '#c4c4c4'): ShapeElement {
  const size = Math.round(Math.min(page.width, page.height) * 0.3);
  const wide = shape === 'arrow' || shape === 'parallelogram' || shape === 'speech';
  const width = wide ? Math.round(size * 1.35) : size;
  return {
    id: uid(),
    type: 'shape',
    shape,
    x: (page.width - width) / 2,
    y: (page.height - size) / 2,
    width,
    height: size,
    rotation: 0,
    opacity: 1,
    fill,
    stroke: '#000000',
    strokeWidth: 0,
    cornerRadius: shape === 'rounded' ? Math.round(size * 0.16) : 0,
  };
}

export function createLine(page: Size, variant: Partial<Pick<LineElement, 'dash' | 'startArrow' | 'endArrow'>> = {}): LineElement {
  const width = Math.round(page.width * 0.4);
  const strokeWidth = Math.max(2, Math.round(Math.min(page.width, page.height) / 200));
  return {
    id: uid(),
    type: 'line',
    x: (page.width - width) / 2,
    y: page.height / 2,
    width,
    height: lineHitHeight(strokeWidth),
    rotation: 0,
    opacity: 1,
    stroke: '#000000',
    strokeWidth,
    dash: 'solid',
    startArrow: false,
    endArrow: false,
    ...variant,
  };
}

export function lineHitHeight(strokeWidth: number) {
  return Math.max(strokeWidth * 4, 12);
}

export function createImage(page: Size, src: string, naturalWidth: number, naturalHeight: number, at?: { x: number; y: number }): ImageElement {
  const fit = Math.min((page.width * 0.6) / naturalWidth, (page.height * 0.6) / naturalHeight, 1);
  const width = Math.round(naturalWidth * fit);
  const height = Math.round(naturalHeight * fit);
  return {
    id: uid(),
    type: 'image',
    src,
    naturalWidth,
    naturalHeight,
    x: at ? at.x - width / 2 : (page.width - width) / 2,
    y: at ? at.y - height / 2 : (page.height - height) / 2,
    width,
    height,
    rotation: 0,
    opacity: 1,
    focusX: 0.5,
    focusY: 0.5,
    cropZoom: 1,
    flipX: false,
    flipY: false,
    cornerRadius: 0,
    brightness: 0,
    contrast: 0,
    saturation: 0,
    blur: 0,
    grayscale: false,
  };
}

export function createModel(page: Size, src: string, color = '#ff5f1f', at?: { x: number; y: number }): ModelElement {
  const size = Math.round(Math.min(page.width, page.height) * 0.45);
  return {
    id: uid(),
    type: 'model',
    src,
    color,
    finish: 'glossy',
    yaw: 30,
    pitch: 15,
    zoom: 1,
    x: at ? at.x - size / 2 : (page.width - size) / 2,
    y: at ? at.y - size / 2 : (page.height - size) / 2,
    width: size,
    height: size,
    rotation: 0,
    opacity: 1,
  };
}

export function cloneElements(elements: DesignElement[], offset = 0): DesignElement[] {
  const groupMap = new Map<string, string>();
  return elements.map((el) => {
    let groupId = el.groupId;
    if (groupId) {
      if (!groupMap.has(groupId)) groupMap.set(groupId, uid());
      groupId = groupMap.get(groupId);
    }
    return { ...el, id: uid(), groupId, x: el.x + offset, y: el.y + offset, locked: false };
  });
}

export function clonePage(page: Page): Page {
  return { ...page, id: uid(), elements: cloneElements(page.elements) };
}

export function scaleElement<T extends DesignElement>(el: T, s: number, dx = 0, dy = 0): T {
  const out = { ...el, x: el.x * s + dx, y: el.y * s + dy, width: el.width * s, height: el.height * s };
  if (out.type === 'text') {
    out.fontSize *= s;
    out.letterSpacing *= s;
  } else if (out.type === 'shape') {
    out.strokeWidth *= s;
    out.cornerRadius *= s;
  } else if (out.type === 'line') {
    out.strokeWidth *= s;
    out.height = lineHitHeight(out.strokeWidth);
  } else if (out.type === 'image') {
    out.cornerRadius *= s;
  }
  return out;
}

export function fitPage(page: Page, from: Size, to: Size): Page {
  const s = Math.min(to.width / from.width, to.height / from.height);
  const dx = (to.width - from.width * s) / 2;
  const dy = (to.height - from.height * s) / 2;
  return { ...page, elements: page.elements.map((el) => scaleElement(el, s, dx, dy)) };
}

export type Box = { x: number; y: number; width: number; height: number };

export function elementBounds(el: Box & { rotation: number }): Box {
  if (!el.rotation) return { x: el.x, y: el.y, width: el.width, height: el.height };
  const r = (el.rotation * Math.PI) / 180;
  const cos = Math.cos(r);
  const sin = Math.sin(r);
  const corners = [
    [0, 0],
    [el.width, 0],
    [el.width, el.height],
    [0, el.height],
  ].map(([px, py]) => [el.x + px * cos - py * sin, el.y + px * sin + py * cos]);
  const xs = corners.map((c) => c[0]);
  const ys = corners.map((c) => c[1]);
  const x = Math.min(...xs);
  const y = Math.min(...ys);
  return { x, y, width: Math.max(...xs) - x, height: Math.max(...ys) - y };
}

export function unionBounds(boxes: Box[]): Box | null {
  if (!boxes.length) return null;
  const x = Math.min(...boxes.map((b) => b.x));
  const y = Math.min(...boxes.map((b) => b.y));
  const right = Math.max(...boxes.map((b) => b.x + b.width));
  const bottom = Math.max(...boxes.map((b) => b.y + b.height));
  return { x, y, width: right - x, height: bottom - y };
}

export function fontsInDoc(doc: DesignDoc) {
  const out = new Set<string>();
  for (const page of doc.pages) for (const el of page.elements) if (el.type === 'text') out.add(el.fontFamily);
  return out;
}

export function describeElement(el: DesignElement) {
  switch (el.type) {
    case 'text':
      return el.text.split('\n')[0].slice(0, 40) || 'Text';
    case 'shape':
      return el.shape.charAt(0).toUpperCase() + el.shape.slice(1).replace('-', ' ');
    case 'line':
      return el.endArrow || el.startArrow ? 'Arrow' : 'Line';
    case 'image':
      return 'Image';
    case 'model':
      return el.src.startsWith('builtin:') ? `3D ${el.src.slice(8)}` : '3D model';
  }
}

const DEFAULTS: { [K in DesignElement['type']]: Omit<Extract<DesignElement, { type: K }>, 'id' | 'x' | 'y' | 'width' | 'height' | 'type'> } = {
  text: {
    rotation: 0,
    opacity: 1,
    text: '',
    fontFamily: 'Inter',
    fontSize: 32,
    bold: false,
    italic: false,
    underline: false,
    strike: false,
    uppercase: false,
    align: 'left',
    fill: '#000000',
    lineHeight: 1.2,
    letterSpacing: 0,
  },
  shape: { rotation: 0, opacity: 1, shape: 'rect', fill: '#c4c4c4', stroke: '#000000', strokeWidth: 0, cornerRadius: 0 },
  line: { rotation: 0, opacity: 1, stroke: '#000000', strokeWidth: 4, dash: 'solid', startArrow: false, endArrow: false },
  model: { rotation: 0, opacity: 1, src: 'builtin:knot', color: '#ff5f1f', finish: 'glossy', yaw: 30, pitch: 15, zoom: 1 },
  image: {
    rotation: 0,
    opacity: 1,
    src: '',
    naturalWidth: 512,
    naturalHeight: 512,
    focusX: 0.5,
    focusY: 0.5,
    cropZoom: 1,
    flipX: false,
    flipY: false,
    cornerRadius: 0,
    brightness: 0,
    contrast: 0,
    saturation: 0,
    blur: 0,
    grayscale: false,
  },
};

export function normalizeElement(raw: Partial<DesignElement> & { type: DesignElement['type'] }): DesignElement {
  const el = { ...DEFAULTS[raw.type], id: uid(), x: 0, y: 0, width: 100, height: 100, ...raw } as DesignElement;
  if (el.type === 'text' && raw.height === undefined) el.height = el.fontSize * el.lineHeight;
  if (el.type === 'line' && raw.height === undefined) el.height = lineHitHeight(el.strokeWidth);
  return el;
}

export function normalizeDoc(doc: { pages?: Partial<Page>[] } | null | undefined): DesignDoc {
  const pages = (doc?.pages ?? []).map((p) => ({
    id: p.id ?? uid(),
    title: p.title ?? '',
    background: p.background ?? '#ffffff',
    elements: (p.elements ?? []).map((el) => normalizeElement(el)),
  }));
  return { version: 1, pages: pages.length ? pages : [newPage()] };
}

export function imagePlacement(el: Pick<ImageElement, 'width' | 'height' | 'focusX' | 'focusY' | 'cropZoom'>, nw: number, nh: number) {
  const scale = Math.max(el.width / nw, el.height / nh) * Math.max(1, el.cropZoom);
  const width = nw * scale;
  const height = nh * scale;
  return {
    scale,
    width,
    height,
    x: -(width - el.width) * el.focusX,
    y: -(height - el.height) * el.focusY,
  };
}
