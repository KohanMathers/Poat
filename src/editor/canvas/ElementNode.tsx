import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import Konva from 'konva';
import { Arrow, Ellipse, Group, Image as KImage, Path, Rect, Text } from 'react-konva';
import type { KonvaEventObject } from 'konva/lib/Node';
import { SHAPE_PATHS, scalePath } from '../../lib/shapes';
import { useFontsVersion } from '../../lib/fonts';
import type { DesignElement, ImageElement, LineElement, ModelElement, ShapeElement, TextElement } from '../../lib/types';
import { renderModel } from './model3d';
import { useImage } from './useImage';
import { imagePlacement } from '../../lib/elements';

export interface ElementHandlers {
  draggable?: boolean;
  onPointerDown?: (e: KonvaEventObject<MouseEvent | TouchEvent>, el: DesignElement) => void;
  onDblClick?: (el: DesignElement) => void;
  onDragStart?: (e: KonvaEventObject<DragEvent>, el: DesignElement) => void;
  onDragMove?: (e: KonvaEventObject<DragEvent>, el: DesignElement) => void;
  onDragEnd?: (e: KonvaEventObject<DragEvent>, el: DesignElement) => void;
  onHover?: (el: DesignElement | null) => void;
  onTextMeasured?: (id: string, height: number) => void;
}

interface Props extends ElementHandlers {
  el: DesignElement;
  hidden?: boolean;
  listening?: boolean;
}

export function ElementNode({ el, hidden, listening = true, ...h }: Props) {
  return (
    <Group
      id={el.id}
      name="element"
      x={el.x}
      y={el.y}
      rotation={el.rotation}
      opacity={hidden ? 0 : el.opacity}
      listening={listening}
      draggable={h.draggable && !el.locked}
      onMouseDown={(e) => h.onPointerDown?.(e, el)}
      onTouchStart={(e) => h.onPointerDown?.(e, el)}
      onDblClick={() => h.onDblClick?.(el)}
      onDblTap={() => h.onDblClick?.(el)}
      onDragStart={(e) => h.onDragStart?.(e, el)}
      onDragMove={(e) => h.onDragMove?.(e, el)}
      onDragEnd={(e) => h.onDragEnd?.(e, el)}
      onMouseEnter={() => h.onHover?.(el)}
      onMouseLeave={() => h.onHover?.(null)}
    >
      {el.type === 'text' && <TextBody el={el} onMeasured={h.onTextMeasured} />}
      {el.type === 'shape' && <ShapeBody el={el} />}
      {el.type === 'line' && <LineBody el={el} />}
      {el.type === 'image' && <ImageBody el={el} />}
      {el.type === 'model' && <ModelBody el={el} />}
    </Group>
  );
}

export function fontStyleOf(el: Pick<TextElement, 'bold' | 'italic'>) {
  return [el.italic && 'italic', el.bold && 'bold'].filter(Boolean).join(' ') || 'normal';
}

function TextBody({ el, onMeasured }: { el: TextElement; onMeasured?: (id: string, h: number) => void }) {
  const ref = useRef<Konva.Text>(null);
  const fontsVersion = useFontsVersion();
  const decoration = [el.underline && 'underline', el.strike && 'line-through'].filter(Boolean).join(' ');

  useLayoutEffect(() => {
    const node = ref.current;
    if (!node || !onMeasured) return;
    const h = node.height();
    if (Math.abs(h - el.height) > 0.5) onMeasured(el.id, h);
  });

  return (
    <Text
      ref={ref}
      key={fontsVersion}
      text={el.uppercase ? el.text.toUpperCase() : el.text}
      width={el.width}
      fontFamily={`"${el.fontFamily}"`}
      fontSize={el.fontSize}
      fontStyle={fontStyleOf(el)}
      textDecoration={decoration}
      align={el.align}
      fill={el.fill}
      lineHeight={el.lineHeight}
      letterSpacing={el.letterSpacing}
      wrap="word"
    />
  );
}

function ShapeBody({ el }: { el: ShapeElement }) {
  const stroke = el.strokeWidth > 0 ? el.stroke : undefined;
  const common = { fill: el.fill, stroke, strokeWidth: el.strokeWidth };

  if (el.shape === 'rect' || el.shape === 'rounded') {
    return (
      <Rect
        width={el.width}
        height={el.height}
        cornerRadius={Math.min(el.cornerRadius, el.width / 2, el.height / 2)}
        {...common}
      />
    );
  }
  if (el.shape === 'ellipse') {
    return <Ellipse x={el.width / 2} y={el.height / 2} radiusX={el.width / 2} radiusY={el.height / 2} {...common} />;
  }
  return (
    <>
      <Rect width={el.width} height={el.height} fill="transparent" />
      <Path data={scalePath(SHAPE_PATHS[el.shape] ?? '', el.width / 100, el.height / 100)} lineJoin="round" {...common} />
    </>
  );
}

const DASHES = { solid: undefined, dashed: [4, 2.5], dotted: [0.01, 2] };

function LineBody({ el }: { el: LineElement }) {
  const dash = DASHES[el.dash]?.map((d) => d * el.strokeWidth);
  const pointer = el.strokeWidth * 3 + 4;
  const mid = el.height / 2;
  return (
    <>
      <Rect width={el.width} height={el.height} fill="transparent" />
      <Arrow
        points={[0, mid, el.width, mid]}
        stroke={el.stroke}
        fill={el.stroke}
        strokeWidth={el.strokeWidth}
        dash={dash}
        lineCap={el.dash === 'dotted' ? 'round' : 'butt'}
        pointerAtBeginning={el.startArrow}
        pointerAtEnding={el.endArrow}
        pointerLength={pointer}
        pointerWidth={pointer}
      />
    </>
  );
}

function ImageBody({ el }: { el: ImageElement }) {
  const image = useImage(el.src);
  const ref = useRef<Konva.Image>(null);
  const hasFilters = el.brightness !== 0 || el.contrast !== 0 || el.saturation !== 0 || el.blur > 0 || el.grayscale;

  useEffect(() => {
    const node = ref.current;
    if (!node || !image) return;
    if (hasFilters) node.cache({ pixelRatio: 2 });
    else node.clearCache();
    node.getLayer()?.batchDraw();
  }, [image, hasFilters, el.width, el.height, el.brightness, el.contrast, el.saturation, el.blur, el.grayscale, el.focusX, el.focusY, el.cropZoom, el.cornerRadius]);

  if (!image) return <Rect width={el.width} height={el.height} fill="#e4e4e7" cornerRadius={el.cornerRadius} />;

  const nw = image.naturalWidth || el.naturalWidth;
  const nh = image.naturalHeight || el.naturalHeight;
  const place = imagePlacement(el, nw, nh);

  const filters = [
    el.brightness !== 0 && Konva.Filters.Brighten,
    el.contrast !== 0 && Konva.Filters.Contrast,
    el.saturation !== 0 && Konva.Filters.HSL,
    el.blur > 0 && Konva.Filters.Blur,
    el.grayscale && Konva.Filters.Grayscale,
  ].filter(Boolean) as ((imageData: ImageData) => void)[];

  return (
    <KImage
      ref={ref}
      image={image}
      width={el.width}
      height={el.height}
      x={el.flipX ? el.width : 0}
      y={el.flipY ? el.height : 0}
      scaleX={el.flipX ? -1 : 1}
      scaleY={el.flipY ? -1 : 1}
      crop={{ x: -place.x / place.scale, y: -place.y / place.scale, width: el.width / place.scale, height: el.height / place.scale }}
      cornerRadius={Math.min(el.cornerRadius, el.width / 2, el.height / 2)}
      filters={filters}
      brightness={el.brightness / 250}
      contrast={el.contrast / 2}
      saturation={el.saturation / 50}
      blurRadius={(el.blur / 100) * Math.max(el.width, el.height) * 0.04}
    />
  );
}

function ModelBody({ el }: { el: ModelElement }) {
  const [canvas, setCanvas] = useState<HTMLCanvasElement | null>(null);
  const [failed, setFailed] = useState(false);
  const w = Math.round(el.width);
  const h = Math.round(el.height);

  useEffect(() => {
    let live = true;
    renderModel(el, w, h).then(
      (c) => {
        if (!live) return;
        setCanvas(c);
        setFailed(false);
      },
      (err) => {
        console.error(err);
        if (live) setFailed(true);
      },
    );
    return () => {
      live = false;
    };
  }, [el.src, el.color, el.finish, el.yaw, el.pitch, el.zoom, w, h]);

  if (failed) {
    return (
      <>
        <Rect width={el.width} height={el.height} fill="#efebe3" stroke="#d6d0c4" strokeWidth={1} dash={[6, 4]} strokeScaleEnabled={false} />
        <Text
          text="This model couldn’t be loaded"
          width={el.width}
          y={el.height / 2 - 10}
          align="center"
          fontSize={Math.max(10, Math.min(18, el.width / 14))}
          fill="#8c877d"
        />
      </>
    );
  }
  if (!canvas) return <Rect width={el.width} height={el.height} fill="rgba(0,0,0,0.03)" />;
  return <KImage image={canvas} width={el.width} height={el.height} />;
}
