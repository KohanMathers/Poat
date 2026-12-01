import { useEffect, useMemo, useRef, useState } from 'react';
import Konva from 'konva';
import { Group, Image as KImage, Layer, Line, Rect, Stage, Transformer } from 'react-konva';
import type { KonvaEventObject } from 'konva/lib/Node';
import type { DesignElement, ImageElement, Page } from '../../lib/types';
import { elementBounds, imagePlacement, type Box } from '../../lib/elements';
import {
  applyTransforms,
  clearSelection,
  moveElements,
  select,
  setActivePage,
  setContentMode,
  startEditing,
  updateElements,
  syncTextHeight,
  toggleSelect,
  useEditor,
} from '../store';
import { openContextMenu } from '../ContextMenu';
import { ElementNode } from './ElementNode';
import { useImage } from './useImage';

export const ACCENT = '#ff5f1f';

const stages = new Map<string, Konva.Stage>();
export function getStage(pageId: string) {
  return stages.get(pageId);
}

type Guide = { axis: 'x' | 'y'; at: number };
type TransformBox = { x: number; y: number; width: number; height: number; rotation: number };

const CORNERS = ['top-left', 'top-right', 'bottom-left', 'bottom-right'];
const SIDES_X = ['middle-left', 'middle-right'];
const ALL_ANCHORS = [...CORNERS, ...SIDES_X, 'top-center', 'bottom-center'];
const SNAP_PX = 6;

interface Props {
  page: Page;
  width: number;
  height: number;
  zoom: number;
  active: boolean;
}

export function PageCanvas({ page, width, height, zoom, active }: Props) {
  const selection = useEditor((s) => (active ? s.selection : EMPTY));
  const editingId = useEditor((s) => s.editingId);
  const contentId = useEditor((s) => (active ? s.contentId : null));
  const stageRef = useRef<Konva.Stage>(null);
  const trRef = useRef<Konva.Transformer>(null);
  const [guides, setGuides] = useState<Guide[]>([]);
  const [hoverId, setHoverId] = useState<string | null>(null);
  const [marquee, setMarquee] = useState<Box | null>(null);

  const byId = useMemo(() => new Map(page.elements.map((el) => [el.id, el])), [page.elements]);
  const selected = selection.map((id) => byId.get(id)).filter(Boolean) as DesignElement[];

  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;
    stages.set(page.id, stage);
    return () => {
      stages.delete(page.id);
    };
  }, [page.id]);

  useEffect(() => {
    const tr = trRef.current;
    const stage = stageRef.current;
    if (!tr || !stage) return;
    const nodes = editingId ? [] : selection.map((id) => stage.findOne(`#${id}`)).filter((n): n is Konva.Node => !!n);
    tr.nodes(nodes);
    tr.getLayer()?.batchDraw();
  }, [selection, editingId, page.elements]);

  const single = selected.length === 1 ? selected[0] : null;
  const locked = selected.some((el) => el.locked);
  const orbiting = !!contentId && selection.includes(contentId);
  const cropping = orbiting && single?.type === 'image' ? single : null;
  const anchors = locked || orbiting
    ? []
    : single?.type === 'text'
      ? [...CORNERS, ...SIDES_X]
      : single?.type === 'line'
        ? SIDES_X
        : ALL_ANCHORS;

  function onElementDown(e: KonvaEventObject<MouseEvent | TouchEvent>, el: DesignElement) {
    if ('button' in e.evt && e.evt.button === 2) return;
    e.cancelBubble = true;
    if (el.type === 'model' && el.id === contentId) return startOrbit(e.evt, el);
    if (el.type === 'image' && el.id === contentId) return startCropPan(e.evt, el);
    if (e.evt.shiftKey || e.evt.metaKey || e.evt.ctrlKey) return toggleSelect(el.id);
    if (!selection.includes(el.id)) select([el.id]);
  }

  function startOrbit(evt: MouseEvent | TouchEvent, el: DesignElement & { type: 'model' }) {
    const point = 'touches' in evt ? evt.touches[0] : evt;
    const start = { x: point.clientX, y: point.clientY };
    const stage = stageRef.current;
    if (stage) stage.container().style.cursor = 'grabbing';
    const move = (ev: PointerEvent) => {
      const yaw = el.yaw - (ev.clientX - start.x) * 0.5;
      const pitch = Math.max(-89, Math.min(89, el.pitch + (ev.clientY - start.y) * 0.4));
      updateElements([el.id], { yaw: ((((yaw + 180) % 360) + 360) % 360) - 180, pitch }, `orbit:${el.id}`);
    };
    const up = () => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      if (stage) stage.container().style.cursor = '';
    };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
  }

  function startCropPan(evt: MouseEvent | TouchEvent, el: ImageElement) {
    const point = 'touches' in evt ? evt.touches[0] : evt;
    const start = { x: point.clientX, y: point.clientY };
    const place = imagePlacement(el, el.naturalWidth, el.naturalHeight);
    const r = (-el.rotation * Math.PI) / 180;
    const clamp = (v: number) => Math.min(1, Math.max(0, v));
    const move = (ev: PointerEvent) => {
      const dx = (ev.clientX - start.x) / zoom;
      const dy = (ev.clientY - start.y) / zoom;
      const lx = (dx * Math.cos(r) - dy * Math.sin(r)) * (el.flipX ? -1 : 1);
      const ly = (dx * Math.sin(r) + dy * Math.cos(r)) * (el.flipY ? -1 : 1);
      const spareX = place.width - el.width;
      const spareY = place.height - el.height;
      updateElements(
        [el.id],
        {
          focusX: spareX > 0.5 ? clamp(el.focusX - lx / spareX) : 0.5,
          focusY: spareY > 0.5 ? clamp(el.focusY - ly / spareY) : 0.5,
        },
        `crop:${el.id}`,
      );
    };
    const up = () => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
    };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
  }

  function onBackgroundDown(e: KonvaEventObject<MouseEvent | TouchEvent>) {
    const stage = stageRef.current;
    if (!stage) return;
    if ('button' in e.evt && e.evt.button !== 0) return;
    const target = e.target;
    if (target !== stage && target.name() !== 'background') return;

    setActivePage(page.id);
    const start = stage.getPointerPosition();
    if (!start) return clearSelection();
    const origin = { x: start.x / zoom, y: start.y / zoom };
    let moved = false;

    const move = (ev: PointerEvent) => {
      const rect = stage.container().getBoundingClientRect();
      const x = (ev.clientX - rect.left) / zoom;
      const y = (ev.clientY - rect.top) / zoom;
      if (!moved && Math.hypot(x - origin.x, y - origin.y) * zoom < 4) return;
      moved = true;
      setMarquee({ x: Math.min(x, origin.x), y: Math.min(y, origin.y), width: Math.abs(x - origin.x), height: Math.abs(y - origin.y) });
    };
    const up = (ev: PointerEvent) => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      setMarquee(null);
      if (!moved) return clearSelection();
      const rect = stage.container().getBoundingClientRect();
      const x = (ev.clientX - rect.left) / zoom;
      const y = (ev.clientY - rect.top) / zoom;
      const box = { x: Math.min(x, origin.x), y: Math.min(y, origin.y), width: Math.abs(x - origin.x), height: Math.abs(y - origin.y) };
      const hits = page.elements.filter((el) => !el.locked && intersects(elementBounds(el), box)).map((el) => el.id);
      if (hits.length) select(hits);
      else clearSelection();
    };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
  }

  function onContextMenu(e: KonvaEventObject<PointerEvent>) {
    e.evt.preventDefault();
    const group = e.target.findAncestor('.element', true) as Konva.Node | undefined;
    if (group) {
      if (!selection.includes(group.id())) select([group.id()]);
    } else {
      setActivePage(page.id);
      clearSelection();
    }
    openContextMenu(e.evt.clientX, e.evt.clientY);
  }

  function snapLines(exclude: Set<string>) {
    const xs = [0, width / 2, width];
    const ys = [0, height / 2, height];
    for (const el of page.elements) {
      if (exclude.has(el.id)) continue;
      const b = elementBounds(el);
      xs.push(b.x, b.x + b.width / 2, b.x + b.width);
      ys.push(b.y, b.y + b.height / 2, b.y + b.height);
    }
    return { xs, ys };
  }

  function nearest(value: number, lines: number[]) {
    const threshold = SNAP_PX / zoom;
    let best: { d: number; line: number } | null = null;
    for (const line of lines) {
      const d = Math.abs(line - value);
      if (d < threshold && (!best || d < best.d)) best = { d, line };
    }
    return best;
  }

  function snapResize(oldBox: TransformBox, newBox: TransformBox): TransformBox {
    if (Math.abs(newBox.width) < 6 || Math.abs(newBox.height) < 2) return oldBox;
    const tr = trRef.current;
    const anchor = tr?.getActiveAnchor();
    const quarter = Math.PI / 2;
    const tilt = Math.abs(newBox.rotation % quarter);
    if (!tr || !anchor || anchor === 'rotater' || Math.min(tilt, quarter - tilt) > 0.01) {
      if (guides.length) setGuides([]);
      return newBox;
    }

    const { xs, ys } = snapLines(new Set(tr.nodes().map((n) => n.id())));
    let x = newBox.x / zoom;
    let y = newBox.y / zoom;
    let w = newBox.width / zoom;
    let h = newBox.height / zoom;
    const right = x + w;
    const bottom = y + h;
    const ratio = w / h;
    const left = anchor.includes('left');
    const top = anchor.startsWith('top');
    const corner = CORNERS.includes(anchor);

    let sx = left ? nearest(x, xs) : anchor.includes('right') ? nearest(right, xs) : null;
    let sy = top ? nearest(y, ys) : anchor.startsWith('bottom') ? nearest(bottom, ys) : null;
    if (corner && sx && sy) {
      if (sx.d <= sy.d) sy = null;
      else sx = null;
    }

    if (sx) {
      if (left) {
        x = sx.line;
        w = right - x;
      } else {
        w = sx.line - x;
      }
      if (corner) {
        h = w / ratio;
        if (top) y = bottom - h;
      }
    }
    if (sy) {
      if (top) {
        y = sy.line;
        h = bottom - y;
      } else {
        h = sy.line - y;
      }
      if (corner) {
        w = h * ratio;
        if (left) x = right - w;
      }
    }

    const found: Guide[] = [];
    if (sx) found.push({ axis: 'x', at: sx.line });
    if (sy) found.push({ axis: 'y', at: sy.line });
    setGuides(found);
    if (w * zoom < 6 || h * zoom < 2) return oldBox;
    return { ...newBox, x: x * zoom, y: y * zoom, width: w * zoom, height: h * zoom };
  }

  function onDragMove(e: KonvaEventObject<DragEvent>) {
    const node = e.target;
    const tr = trRef.current;
    if (!tr || tr.nodes().length !== 1 || node.name() !== 'element') {
      setGuides([]);
      return;
    }
    const layer = node.getLayer()!;
    const box = node.getClientRect({ relativeTo: layer });
    const threshold = SNAP_PX / zoom;

    const { xs, ys } = snapLines(new Set([node.id()]));

    const found: Guide[] = [];
    const snapAxis = (edges: number[], lines: number[], axis: 'x' | 'y') => {
      let best: { d: number; line: number } | null = null;
      for (const edge of edges) {
        for (const line of lines) {
          const d = line - edge;
          if (Math.abs(d) < threshold && (!best || Math.abs(d) < Math.abs(best.d))) best = { d, line };
        }
      }
      if (best) {
        if (axis === 'x') node.x(node.x() + best.d);
        else node.y(node.y() + best.d);
        found.push({ axis, at: best.line });
      }
    };
    snapAxis([box.x, box.x + box.width / 2, box.x + box.width], xs, 'x');
    snapAxis([box.y, box.y + box.height / 2, box.y + box.height], ys, 'y');
    setGuides(found);
  }

  function onDragEnd(e: KonvaEventObject<DragEvent>) {
    setGuides([]);
    const nodes = trRef.current?.nodes() ?? [];
    const moved = nodes.includes(e.target) || e.target.name() !== 'element' ? nodes : [e.target];
    if (moved.length) moveElements(moved.map((n) => ({ id: n.id(), x: n.x(), y: n.y() })));
  }

  function onTransform() {
    const tr = trRef.current;
    if (!tr) return;
    const anchor = tr.getActiveAnchor() ?? '';
    if (!SIDES_X.includes(anchor)) return;
    for (const node of tr.nodes()) {
      const el = byId.get(node.id());
      if (el?.type !== 'text') continue;
      const text = (node as Konva.Group).findOne('Text') as Konva.Text;
      const sx = node.scaleX();
      node.scaleX(1);
      text.width(Math.max(text.fontSize() * 0.6, text.width() * sx));
    }
  }

  function onTransformEnd() {
    setGuides([]);
    const tr = trRef.current;
    if (!tr) return;
    const anchor = tr.getActiveAnchor() ?? '';
    const changes = tr.nodes().map((node) => {
      const el = byId.get(node.id())!;
      const sx = node.scaleX();
      const sy = node.scaleY();
      node.scaleX(1);
      node.scaleY(1);
      const patch: Partial<DesignElement> = { x: node.x(), y: node.y(), rotation: normalizeAngle(node.rotation()) };

      if (el.type === 'text') {
        const text = (node as Konva.Group).findOne('Text') as Konva.Text;
        if (SIDES_X.includes(anchor)) {
          Object.assign(patch, { width: text.width() });
        } else {
          Object.assign(patch, {
            width: el.width * sx,
            fontSize: Math.max(1, Math.round(el.fontSize * sx * 10) / 10),
            letterSpacing: el.letterSpacing * sx,
          });
        }
      } else if (el.type === 'line') {
        Object.assign(patch, { width: Math.max(4, el.width * sx) });
      } else {
        Object.assign(patch, { width: Math.max(2, el.width * sx), height: Math.max(2, el.height * sy) });
      }
      return { id: el.id, patch };
    });
    applyTransforms(changes);
  }

  const hovered = hoverId && !selection.includes(hoverId) ? byId.get(hoverId) : null;

  return (
    <Stage
      ref={stageRef}
      width={width * zoom}
      height={height * zoom}
      scaleX={zoom}
      scaleY={zoom}
      onMouseDown={onBackgroundDown}
      onTouchStart={onBackgroundDown}
      onContextMenu={onContextMenu}
    >
      <Layer>
        <Rect name="background" width={width} height={height} fill={page.background} />
        <Group clipX={0} clipY={0} clipWidth={width} clipHeight={height}>
          {page.elements.map((el) => (
            <ElementNode
              key={el.id}
              el={el}
              hidden={el.id === editingId}
              draggable={el.id !== contentId}
              onPointerDown={onElementDown}
              onDblClick={(el) => {
                if (el.locked) return;
                if (el.type === 'text') startEditing(el.id);
                if (el.type === 'model' || el.type === 'image') setContentMode(el.id === contentId ? null : el.id);
              }}
              onDragMove={onDragMove}
              onDragEnd={onDragEnd}
              onHover={(el) => setHoverId(el?.id ?? null)}
              onTextMeasured={syncTextHeight}
            />
          ))}
        </Group>
      </Layer>
      <Layer name="ui">
        {cropping && <CropGhost el={cropping} />}
        {hovered && !orbiting && (
          <Rect
            x={hovered.x}
            y={hovered.y}
            width={hovered.width}
            height={hovered.height}
            rotation={hovered.rotation}
            stroke={ACCENT}
            strokeWidth={1.5}
            strokeScaleEnabled={false}
            listening={false}
          />
        )}
        {guides.map((g, i) => (
          <Line
            key={i}
            points={g.axis === 'x' ? [g.at, -10000, g.at, 10000] : [-10000, g.at, 10000, g.at]}
            stroke="#2f6bff"
            strokeWidth={1}
            strokeScaleEnabled={false}
            dash={[4, 3]}
            listening={false}
          />
        ))}
        {marquee && (
          <Rect
            {...marquee}
            fill="rgba(255, 95, 31, 0.07)"
            stroke={ACCENT}
            strokeWidth={1}
            strokeScaleEnabled={false}
            listening={false}
          />
        )}
        <Transformer
          ref={trRef}
          visible={active}
          enabledAnchors={anchors}
          rotateEnabled={!locked && !orbiting}
          borderDash={orbiting ? [6, 4] : undefined}
          keepRatio
          flipEnabled={false}
          borderStroke={locked ? '#9ca3af' : ACCENT}
          borderStrokeWidth={1.5}
          anchorStroke="#d4d4d8"
          anchorFill="#ffffff"
          anchorSize={11}
          anchorCornerRadius={6}
          anchorStrokeWidth={1}
          rotateAnchorOffset={28}
          rotateAnchorAngle={180}
          rotateLineVisible={false}
          rotationSnaps={[0, 45, 90, 135, 180, 225, 270, 315]}
          rotationSnapTolerance={4}
          ignoreStroke
          anchorStyleFunc={(anchor) => {
            if (anchor.hasName('middle-left') || anchor.hasName('middle-right')) {
              anchor.height(18);
              anchor.width(7);
              anchor.offsetX(3.5);
              anchor.offsetY(9);
            }
            if (anchor.hasName('top-center') || anchor.hasName('bottom-center')) {
              anchor.width(18);
              anchor.height(7);
              anchor.offsetX(9);
              anchor.offsetY(3.5);
            }
            if (anchor.hasName('rotater')) {
              anchor.cornerRadius(10);
              anchor.width(20);
              anchor.height(20);
              anchor.offsetX(10);
              anchor.offsetY(10);
            }
          }}
          boundBoxFunc={snapResize}
          onTransform={onTransform}
          onTransformEnd={onTransformEnd}
        />
      </Layer>
    </Stage>
  );
}

const EMPTY: string[] = [];

function intersects(a: Box, b: Box) {
  return a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y;
}

function normalizeAngle(deg: number) {
  const d = ((deg % 360) + 360) % 360;
  return Math.round((d > 180 ? d - 360 : d) * 100) / 100;
}

function CropGhost({ el }: { el: ImageElement }) {
  const image = useImage(el.src);
  if (!image) return null;
  const place = imagePlacement(el, image.naturalWidth || el.naturalWidth, image.naturalHeight || el.naturalHeight);
  const x = el.flipX ? -(place.width - el.width) * (1 - el.focusX) : place.x;
  const y = el.flipY ? -(place.height - el.height) * (1 - el.focusY) : place.y;
  return (
    <Group x={el.x} y={el.y} rotation={el.rotation} listening={false}>
      <KImage
        image={image}
        x={el.flipX ? x + place.width : x}
        y={el.flipY ? y + place.height : y}
        width={place.width}
        height={place.height}
        scaleX={el.flipX ? -1 : 1}
        scaleY={el.flipY ? -1 : 1}
        opacity={0.3}
      />
      <Rect width={el.width} height={el.height} stroke={ACCENT} strokeWidth={2} strokeScaleEnabled={false} />
    </Group>
  );
}
