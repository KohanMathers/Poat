export type ShapeKind =
  | 'rect'
  | 'rounded'
  | 'ellipse'
  | 'triangle'
  | 'right-triangle'
  | 'diamond'
  | 'pentagon'
  | 'hexagon'
  | 'octagon'
  | 'star'
  | 'star-6'
  | 'burst'
  | 'heart'
  | 'arrow'
  | 'chevron'
  | 'cross'
  | 'parallelogram'
  | 'trapezoid'
  | 'speech'
  | 'arch'
  | 'blob';

interface ElementBase {
  id: string;
  x: number;
  y: number;
  width: number;
  height: number;
  rotation: number;
  opacity: number;
  locked?: boolean;
  groupId?: string;
}

export interface TextElement extends ElementBase {
  type: 'text';
  text: string;
  fontFamily: string;
  fontSize: number;
  bold: boolean;
  italic: boolean;
  underline: boolean;
  strike: boolean;
  uppercase: boolean;
  align: 'left' | 'center' | 'right' | 'justify';
  fill: string;
  lineHeight: number;
  letterSpacing: number;
}

export interface ShapeElement extends ElementBase {
  type: 'shape';
  shape: ShapeKind;
  fill: string;
  stroke: string;
  strokeWidth: number;
  cornerRadius: number;
}

export type LineDash = 'solid' | 'dashed' | 'dotted';

export interface LineElement extends ElementBase {
  type: 'line';
  stroke: string;
  strokeWidth: number;
  dash: LineDash;
  startArrow: boolean;
  endArrow: boolean;
}

export interface ImageElement extends ElementBase {
  type: 'image';
  src: string;
  naturalWidth: number;
  naturalHeight: number;
  focusX: number;
  focusY: number;
  cropZoom: number;
  flipX: boolean;
  flipY: boolean;
  cornerRadius: number;
  brightness: number;
  contrast: number;
  saturation: number;
  blur: number;
  grayscale: boolean;
}

export type ModelFinish = 'matte' | 'glossy' | 'metal';

export interface ModelElement extends ElementBase {
  type: 'model';
  src: string;
  color: string;
  finish: ModelFinish;
  yaw: number;
  pitch: number;
  zoom: number;
}

export type DesignElement = TextElement | ShapeElement | LineElement | ImageElement | ModelElement;
export type ElementType = DesignElement['type'];

export interface Page {
  id: string;
  title: string;
  background: string;
  elements: DesignElement[];
}

export interface DesignDoc {
  version: 1;
  pages: Page[];
}

export interface DesignSummary {
  id: string;
  title: string;
  width: number;
  height: number;
  thumbnail: string | null;
  shareId: string | null;
  createdAt: number;
  updatedAt: number;
}

export interface Design extends DesignSummary {
  doc: DesignDoc;
}

export interface SharedDesign {
  title: string;
  width: number;
  height: number;
  doc: DesignDoc;
  fonts: CustomFont[];
}

export interface Template {
  id: string;
  title: string;
  category: string;
  width: number;
  height: number;
  doc: DesignDoc;
}

export interface Upload {
  id: string;
  name: string;
  mime: string;
  size: number;
  width: number | null;
  height: number | null;
  url: string;
}

export interface CustomFont {
  id: string;
  family: string;
  url: string;
}

export interface BrandKit {
  colors: string[];
  heading: string | null;
  body: string | null;
  logos: string[];
}

export interface User {
  id: string;
  email: string;
  name: string;
}
