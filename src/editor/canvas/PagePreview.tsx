import { useEffect } from 'react';
import { Group, Layer, Rect, Stage } from 'react-konva';
import { loadFonts } from '../../lib/fonts';
import type { Page } from '../../lib/types';
import { ElementNode } from './ElementNode';

interface Props {
  page: Page;
  width: number;
  height: number;
  size: number;
}

export function PagePreview({ page, width, height, size }: Props) {
  const scale = size / width;
  useEffect(() => {
    loadFonts(page.elements.flatMap((el) => (el.type === 'text' ? [el.fontFamily] : [])));
  }, [page]);

  return (
    <Stage width={size} height={height * scale} scaleX={scale} scaleY={scale} listening={false}>
      <Layer listening={false}>
        <Rect width={width} height={height} fill={page.background} />
        <Group clipX={0} clipY={0} clipWidth={width} clipHeight={height}>
          {page.elements.map((el) => (
            <ElementNode key={el.id} el={el} listening={false} />
          ))}
        </Group>
      </Layer>
    </Stage>
  );
}
