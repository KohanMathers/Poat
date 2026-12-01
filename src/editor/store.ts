import { create } from 'zustand';
import {
  cloneElements,
  clonePage,
  elementBounds,
  fitPage,
  newPage,
  normalizeDoc,
  scaleElement,
  uid,
  unionBounds,
  type Box,
} from '../lib/elements';
import type { Design, DesignElement, Page, Template } from '../lib/types';

export type PanelId = 'templates' | 'elements' | 'text' | 'models' | 'uploads' | 'brand' | 'layers';
export type SaveStatus = 'saved' | 'saving' | 'dirty' | 'error';
export type AlignKind = 'left' | 'center' | 'right' | 'top' | 'middle' | 'bottom';
type ElementPatch = Partial<DesignElement> | ((el: DesignElement) => Partial<DesignElement>);

interface Snapshot {
  width: number;
  height: number;
  pages: Page[];
}

interface EditorState extends Snapshot {
  id: string;
  title: string;
  shareId: string | null;
  activePageId: string;
  selection: string[];
  editingId: string | null;
  contentId: string | null;
  zoom: number;
  panel: PanelId | null;
  past: Snapshot[];
  future: Snapshot[];
  mergeKey: string | null;
  mergeAt: number;
  revision: number;
  saveStatus: SaveStatus;
}

const HISTORY_LIMIT = 150;
const MERGE_WINDOW = 1000;

let clipboard: DesignElement[] = [];

const initial: EditorState = {
  id: '',
  title: '',
  shareId: null,
  width: 1080,
  height: 1080,
  pages: [],
  activePageId: '',
  selection: [],
  editingId: null,
  contentId: null,
  zoom: 0.5,
  panel: 'templates',
  past: [],
  future: [],
  mergeKey: null,
  mergeAt: 0,
  revision: 0,
  saveStatus: 'saved',
};

export const useEditor = create<EditorState>(() => initial);

const get = useEditor.getState;
const set = useEditor.setState;

export function activePage(s: EditorState = get()) {
  return s.pages.find((p) => p.id === s.activePageId) ?? s.pages[0];
}

export function selectedElements(s: EditorState = get()) {
  const page = activePage(s);
  if (!page) return [];
  const ids = new Set(s.selection);
  return page.elements.filter((el) => ids.has(el.id));
}

export function pageOfElement(id: string, s: EditorState = get()) {
  return s.pages.find((p) => p.elements.some((el) => el.id === id));
}

function withGroups(page: Page, ids: string[]) {
  const groups = new Set(page.elements.filter((el) => ids.includes(el.id) && el.groupId).map((el) => el.groupId));
  return page.elements.filter((el) => ids.includes(el.id) || (el.groupId && groups.has(el.groupId))).map((el) => el.id);
}

function selectionUnits(page: Page, selection: string[]) {
  const units = new Map<string, DesignElement[]>();
  for (const el of page.elements) {
    if (!selection.includes(el.id)) continue;
    const key = el.groupId ?? el.id;
    units.set(key, [...(units.get(key) ?? []), el]);
  }
  return [...units.values()].map((els) => ({ els, box: unionBounds(els.map(elementBounds)) as Box }));
}

function snapshot(s: EditorState): Snapshot {
  return { width: s.width, height: s.height, pages: s.pages };
}

export function commit(change: (doc: Snapshot) => Partial<Snapshot>, mergeKey?: string) {
  const s = get();
  const now = Date.now();
  const merge = mergeKey !== undefined && mergeKey === s.mergeKey && now - s.mergeAt < MERGE_WINDOW;
  const next = change(snapshot(s));
  set({
    ...next,
    past: merge ? s.past : [...s.past.slice(-HISTORY_LIMIT), snapshot(s)],
    future: [],
    mergeKey: mergeKey ?? null,
    mergeAt: now,
    revision: s.revision + 1,
    saveStatus: 'dirty',
  });
}

function restore(snap: Snapshot) {
  const s = get();
  const pageIds = new Set(snap.pages.map((p) => p.id));
  const activePageId = pageIds.has(s.activePageId) ? s.activePageId : snap.pages[0].id;
  const allIds = new Set(snap.pages.flatMap((p) => p.elements.map((el) => el.id)));
  return {
    ...snap,
    activePageId,
    selection: s.selection.filter((id) => allIds.has(id)),
    editingId: null,
    mergeKey: null,
    revision: s.revision + 1,
    saveStatus: 'dirty' as SaveStatus,
  };
}

export function undo() {
  const s = get();
  const prev = s.past[s.past.length - 1];
  if (!prev) return;
  set({ ...restore(prev), past: s.past.slice(0, -1), future: [snapshot(s), ...s.future] });
}

export function redo() {
  const s = get();
  const next = s.future[0];
  if (!next) return;
  set({ ...restore(next), past: [...s.past, snapshot(s)], future: s.future.slice(1) });
}

export function loadDesign(design: Design) {
  const { pages } = normalizeDoc(design.doc);
  set({
    ...initial,
    id: design.id,
    title: design.title,
    shareId: design.shareId,
    width: design.width,
    height: design.height,
    pages,
    activePageId: pages[0].id,
    panel: useEditor.getState().panel,
  });
}

export function setTitle(title: string) {
  set((s) => ({ title, revision: s.revision + 1, saveStatus: 'dirty' }));
}

export function setShareId(shareId: string | null) {
  set({ shareId });
}

export function setSaveStatus(saveStatus: SaveStatus) {
  set({ saveStatus });
}

export function select(ids: string[]) {
  const s = get();
  const page = ids.length ? pageOfElement(ids[0], s) : undefined;
  set({
    selection: page ? withGroups(page, ids) : [],
    activePageId: page?.id ?? s.activePageId,
    editingId: null,
    contentId: s.contentId && ids.includes(s.contentId) ? s.contentId : null,
  });
}

export function toggleSelect(id: string) {
  const s = get();
  const page = pageOfElement(id, s);
  if (!page) return;
  if (page.id !== s.activePageId) return select([id]);
  const unit = withGroups(page, [id]);
  const has = s.selection.includes(id);
  set({ selection: has ? s.selection.filter((x) => !unit.includes(x)) : [...s.selection, ...unit] });
}

export function clearSelection() {
  set({ selection: [], editingId: null, contentId: null });
}

export function setContentMode(id: string | null) {
  set(id ? { contentId: id, selection: [id], editingId: null } : { contentId: null });
}

export function selectAll() {
  const page = activePage();
  if (page) set({ selection: page.elements.filter((el) => !el.locked).map((el) => el.id), editingId: null });
}

export function setActivePage(id: string) {
  if (get().activePageId !== id) set({ activePageId: id, selection: [], editingId: null });
}

export function startEditing(id: string) {
  set({ editingId: id, selection: [id] });
}

export function stopEditing() {
  set({ editingId: null });
}

function mapElements(pages: Page[], ids: Set<string>, patch: ElementPatch): Page[] {
  return pages.map((page) =>
    page.elements.some((el) => ids.has(el.id))
      ? {
        ...page,
        elements: page.elements.map((el) =>
          ids.has(el.id) ? ({ ...el, ...(typeof patch === 'function' ? patch(el) : patch) } as DesignElement) : el,
        ),
      }
      : page,
  );
}

export function updateElements(ids: string[], patch: ElementPatch, mergeKey?: string) {
  if (!ids.length) return;
  const set_ = new Set(ids);
  commit((d) => ({ pages: mapElements(d.pages, set_, patch) }), mergeKey);
}

export function updateSelection(patch: ElementPatch, mergeKey?: string) {
  updateElements(get().selection, patch, mergeKey);
}

export function syncTextHeight(id: string, height: number) {
  set((s) => ({ pages: mapElements(s.pages, new Set([id]), { height }) }));
}

function modifyActivePage(change: (page: Page) => Page, mergeKey?: string) {
  const id = get().activePageId;
  commit((d) => ({ pages: d.pages.map((p) => (p.id === id ? change(p) : p)) }), mergeKey);
}

export function addElements(elements: DesignElement[], pageId = get().activePageId) {
  commit((d) => ({ pages: d.pages.map((p) => (p.id === pageId ? { ...p, elements: [...p.elements, ...elements] } : p)) }));
  set({ activePageId: pageId, selection: elements.map((el) => el.id), editingId: null });
}

export function deleteSelection() {
  const ids = new Set(get().selection);
  if (!ids.size) return;
  modifyActivePage((p) => ({ ...p, elements: p.elements.filter((el) => !ids.has(el.id)) }));
  set({ selection: [], editingId: null });
}

export function duplicateSelection() {
  const els = selectedElements();
  if (!els.length) return;
  const copies = cloneElements(els, Math.round(Math.min(get().width, get().height) * 0.02) || 10);
  addElements(copies);
}

export function copySelection() {
  clipboard = selectedElements().map((el) => ({ ...el }));
}

export function cutSelection() {
  copySelection();
  deleteSelection();
}

export function paste() {
  if (!clipboard.length) return false;
  const page = activePage();
  const overlap = page.elements.some((el) => clipboard.some((c) => c.x === el.x && c.y === el.y));
  addElements(cloneElements(clipboard, overlap ? 20 : 0));
  clipboard = clipboard.map((el) => ({ ...el, x: el.x + 20, y: el.y + 20 }));
  return true;
}

export function hasClipboard() {
  return clipboard.length > 0;
}

export function nudge(dx: number, dy: number) {
  const movable = selectedElements().filter((el) => !el.locked).map((el) => el.id);
  updateElements(movable, (el) => ({ x: el.x + dx, y: el.y + dy }), 'nudge');
}

export function moveElements(moves: { id: string; x: number; y: number }[]) {
  const byId = new Map(moves.map((m) => [m.id, m]));
  updateElements([...byId.keys()], (el) => {
    const m = byId.get(el.id)!;
    return { x: m.x, y: m.y };
  });
}

export function toggleLock() {
  const els = selectedElements();
  const lock = !els.every((el) => el.locked);
  updateSelection({ locked: lock });
}

export function arrange(dir: 'forward' | 'backward' | 'front' | 'back') {
  const ids = new Set(get().selection);
  if (!ids.size) return;
  modifyActivePage((page) => {
    const els = [...page.elements];
    if (dir === 'front') return { ...page, elements: [...els.filter((e) => !ids.has(e.id)), ...els.filter((e) => ids.has(e.id))] };
    if (dir === 'back') return { ...page, elements: [...els.filter((e) => ids.has(e.id)), ...els.filter((e) => !ids.has(e.id))] };
    if (dir === 'forward') {
      for (let i = els.length - 2; i >= 0; i--) {
        if (ids.has(els[i].id) && !ids.has(els[i + 1].id)) [els[i], els[i + 1]] = [els[i + 1], els[i]];
      }
    } else {
      for (let i = 1; i < els.length; i++) {
        if (ids.has(els[i].id) && !ids.has(els[i - 1].id)) [els[i], els[i - 1]] = [els[i - 1], els[i]];
      }
    }
    return { ...page, elements: els };
  });
}

export function reorderElement(id: string, toIndex: number) {
  modifyActivePage((page) => {
    const els = page.elements.filter((e) => e.id !== id);
    const el = page.elements.find((e) => e.id === id);
    if (!el) return page;
    els.splice(toIndex, 0, el);
    return { ...page, elements: els };
  });
}

export function align(kind: AlignKind) {
  const s = get();
  const page = activePage(s);
  const units = selectionUnits(page, s.selection);
  if (!units.length) return;
  const target: Box = units.length === 1 ? { x: 0, y: 0, width: s.width, height: s.height } : unionBounds(units.map((u) => u.box))!;

  const deltas = new Map<string, { dx: number; dy: number }>();
  for (const { els, box } of units) {
    let dx = 0;
    let dy = 0;
    if (kind === 'left') dx = target.x - box.x;
    if (kind === 'center') dx = target.x + target.width / 2 - (box.x + box.width / 2);
    if (kind === 'right') dx = target.x + target.width - (box.x + box.width);
    if (kind === 'top') dy = target.y - box.y;
    if (kind === 'middle') dy = target.y + target.height / 2 - (box.y + box.height / 2);
    if (kind === 'bottom') dy = target.y + target.height - (box.y + box.height);
    els.forEach((el) => deltas.set(el.id, { dx, dy }));
  }
  updateElements([...deltas.keys()], (el) => {
    const d = deltas.get(el.id)!;
    return { x: el.x + d.dx, y: el.y + d.dy };
  });
}

export function distribute(axis: 'x' | 'y') {
  const s = get();
  const units = selectionUnits(activePage(s), s.selection);
  if (units.length < 3) return;
  const pos = axis === 'x' ? 'x' : 'y';
  const size = axis === 'x' ? 'width' : 'height';
  units.sort((a, b) => a.box[pos] - b.box[pos]);
  const first = units[0].box;
  const last = units[units.length - 1].box;
  const total = units.reduce((sum, u) => sum + u.box[size], 0);
  const gap = (last[pos] + last[size] - first[pos] - total) / (units.length - 1);

  const deltas = new Map<string, number>();
  let cursor = first[pos];
  for (const u of units) {
    const d = cursor - u.box[pos];
    u.els.forEach((el) => deltas.set(el.id, d));
    cursor += u.box[size] + gap;
  }
  updateElements([...deltas.keys()], (el) => ({ [pos]: el[pos] + deltas.get(el.id)! }));
}

export function groupSelection() {
  const s = get();
  if (s.selection.length < 2) return;
  const groupId = uid();
  updateSelection({ groupId });
}

export function ungroupSelection() {
  updateSelection({ groupId: undefined });
}

export function applyTransforms(changes: { id: string; patch: Partial<DesignElement> }[]) {
  const byId = new Map(changes.map((c) => [c.id, c.patch]));
  updateElements([...byId.keys()], (el) => byId.get(el.id)!);
}

export function addPage(afterId?: string, page: Page = newPage()) {
  commit((d) => {
    const index = afterId ? d.pages.findIndex((p) => p.id === afterId) + 1 : d.pages.length;
    const pages = [...d.pages];
    pages.splice(index, 0, page);
    return { pages };
  });
  set({ activePageId: page.id, selection: [], editingId: null });
  return page.id;
}

export function duplicatePage(id: string) {
  const page = get().pages.find((p) => p.id === id);
  if (page) addPage(id, clonePage(page));
}

export function deletePage(id: string) {
  const s = get();
  if (s.pages.length <= 1) {
    commit((d) => ({ pages: d.pages.map((p) => (p.id === id ? { ...p, elements: [], background: '#ffffff' } : p)) }));
    set({ selection: [] });
    return;
  }
  const index = s.pages.findIndex((p) => p.id === id);
  commit((d) => ({ pages: d.pages.filter((p) => p.id !== id) }));
  const pages = get().pages;
  set({ activePageId: pages[Math.min(index, pages.length - 1)].id, selection: [], editingId: null });
}

export function movePage(id: string, dir: -1 | 1) {
  commit((d) => {
    const pages = [...d.pages];
    const i = pages.findIndex((p) => p.id === id);
    const j = i + dir;
    if (i < 0 || j < 0 || j >= pages.length) return {};
    [pages[i], pages[j]] = [pages[j], pages[i]];
    return { pages };
  });
}

export function updatePage(id: string, patch: Partial<Omit<Page, 'id' | 'elements'>>, mergeKey?: string) {
  commit((d) => ({ pages: d.pages.map((p) => (p.id === id ? { ...p, ...patch } : p)) }), mergeKey);
}

export function applyTemplate(template: Template) {
  const s = get();
  const target = { width: s.width, height: s.height };
  const pages = normalizeDoc(template.doc).pages.map((p) => fitPage(clonePage(p), template, target));
  const current = activePage(s);

  if (current && current.elements.length === 0 && pages.length === 1) {
    commit((d) => ({
      pages: d.pages.map((p) => (p.id === current.id ? { ...pages[0], id: current.id, title: p.title } : p)),
    }));
    set({ selection: [], editingId: null });
    return;
  }
  commit((d) => {
    const index = d.pages.findIndex((p) => p.id === s.activePageId) + 1;
    const next = [...d.pages];
    next.splice(index, 0, ...pages);
    return { pages: next };
  });
  set({ activePageId: pages[0].id, selection: [], editingId: null });
}

export function resizeDesign(width: number, height: number, scaleContent: boolean) {
  commit((d) => {
    if (!scaleContent) return { width, height };
    const sx = width / d.width;
    const sy = height / d.height;
    const s = Math.min(sx, sy);
    const dx = (width - d.width * s) / 2;
    const dy = (height - d.height * s) / 2;
    return {
      width,
      height,
      pages: d.pages.map((p) => ({ ...p, elements: p.elements.map((el) => scaleElement(el, s, dx, dy)) })),
    };
  });
}

export function setZoom(zoom: number) {
  set({ zoom: Math.min(4, Math.max(0.05, zoom)) });
}

export function setPanel(panel: PanelId | null) {
  set({ panel });
}

export function togglePanel(panel: PanelId) {
  set((s) => ({ panel: s.panel === panel ? null : panel }));
}
