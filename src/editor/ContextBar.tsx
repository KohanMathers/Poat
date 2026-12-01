import { useEffect, useState, type ReactNode } from 'react';
import { useShallow } from 'zustand/react/shallow';
import {
  AlignCenter,
  AlignHorizontalJustifyCenter,
  AlignHorizontalJustifyEnd,
  AlignHorizontalJustifyStart,
  AlignHorizontalSpaceAround,
  AlignJustify,
  AlignLeft,
  AlignRight,
  AlignVerticalJustifyCenter,
  AlignVerticalJustifyEnd,
  AlignVerticalJustifyStart,
  AlignVerticalSpaceAround,
  ArrowDownToLine,
  ArrowLeft,
  ArrowRight,
  ArrowUpToLine,
  BringToFront,
  Bold,
  Check,
  Crop,
  Copy,
  FlipHorizontal2,
  FlipVertical2,
  Group,
  Italic,
  Lock,
  Maximize2,
  Minus,
  Plus,
  Rotate3d,
  SendToBack,
  SlidersHorizontal,
  Strikethrough,
  Trash2,
  Underline,
  Ungroup,
  Unlock,
} from 'lucide-react';
import type { DesignElement, ImageElement, LineDash, LineElement, ModelElement, ModelFinish, ShapeElement, TextElement } from '../lib/types';
import { lineHitHeight } from '../lib/elements';
import { ColorDot, ColorPicker } from '../ui/ColorPicker';
import { FontPicker } from '../ui/FontPicker';
import { IconButton } from '../ui/IconButton';
import { Popover } from '../ui/Popover';
import { Slider } from '../ui/Slider';
import {
  activePage,
  addPage,
  align,
  arrange,
  deleteSelection,
  distribute,
  duplicateSelection,
  groupSelection,
  selectedElements,
  setContentMode,
  toggleLock,
  ungroupSelection,
  updatePage,
  updateSelection,
  useEditor,
} from './store';
import { MOD } from './shortcuts';
import { openDialog } from './Header';

export function ContextBar() {
  const els = useEditor(useShallow((s) => selectedElements(s)));
  const editing = useEditor((s) => s.editingId);
  const contentId = useEditor((s) => s.contentId);

  if (!els.length)
    return (
      <div className="context-bar">
        <PageControls />
      </div>
    );

  if (contentId && els.length === 1 && els[0].type === 'image' && els[0].id === contentId) {
    return (
      <div className="context-bar">
        <CropControls el={els[0]} />
      </div>
    );
  }

  const types = new Set(els.map((el) => el.type));
  const only = types.size === 1 ? els[0].type : null;
  const locked = els.every((el) => el.locked);

  return (
    <div className="context-bar">
      <div className="context-bar__group">
        {locked ? (
          <span className="context-bar__note">
            <Lock size={15} /> Locked
          </span>
        ) : (
          <>
            {only === 'text' && <TextControls els={els as TextElement[]} />}
            {only === 'shape' && <ShapeControls els={els as ShapeElement[]} />}
            {only === 'line' && <LineControls els={els as LineElement[]} />}
            {only === 'image' && <ImageControls els={els as ImageElement[]} />}
            {only === 'model' && <ModelControls els={els as ModelElement[]} />}
            {!only && <span className="context-bar__note">{els.length} elements</span>}
          </>
        )}
      </div>
      {!editing && <span className="context-bar__divider" />}
      {!editing && <CommonControls els={els} locked={locked} />}
    </div>
  );
}

function PageControls() {
  const page = useEditor((s) => activePage(s));
  const index = useEditor((s) => s.pages.findIndex((p) => p.id === s.activePageId));
  const count = useEditor((s) => s.pages.length);
  if (!page) return null;
  return (
    <div className="context-bar__group">
      <ColorPicker
        value={page.background}
        onChange={(c) => updatePage(page.id, { background: c }, `bg:${page.id}`)}
        trigger={({ toggle, ref }) => (
          <button ref={ref} className="tool-btn" onClick={toggle}>
            <ColorDot color={page.background} />
            Background
          </button>
        )}
      />
      <button className="tool-btn" onClick={() => openDialog('resize')}>
        <Maximize2 size={16} /> Resize
      </button>
      <span className="context-bar__divider" />
      <span className="context-bar__note page-count">
        Page {index + 1}
        <span className="muted">/ {count}</span>
      </span>
      <button className="tool-btn" onClick={() => addPage(page.id)}>
        <Plus size={16} /> Add page
      </button>
    </div>
  );
}

const ALIGN_CYCLE: TextElement['align'][] = ['left', 'center', 'right', 'justify'];
const ALIGN_ICON = { left: AlignLeft, center: AlignCenter, right: AlignRight, justify: AlignJustify };

function TextControls({ els }: { els: TextElement[] }) {
  const first = els[0];
  const all = (fn: (el: TextElement) => boolean) => els.every(fn);
  const AlignIcon = ALIGN_ICON[first.align];

  return (
    <>
      <FontPicker value={first.fontFamily} onChange={(fontFamily) => updateSelection({ fontFamily })} />
      <FontSize value={first.fontSize} onChange={(fontSize) => updateSelection({ fontSize }, 'font-size')} />
      <ColorPicker
        value={first.fill}
        onChange={(fill) => updateSelection({ fill }, 'text-color')}
        trigger={({ toggle, ref }) => (
          <IconButton ref={ref} label="Text colour" onClick={toggle} className="text-color-btn">
            <span className="text-color-btn__a">A</span>
            <span className="text-color-btn__bar" style={{ background: first.fill }} />
          </IconButton>
        )}
      />
      <Divider />
      <IconButton label={`Bold (${MOD}B)`} active={all((e) => e.bold)} onClick={() => updateSelection({ bold: !all((e) => e.bold) })}>
        <Bold size={18} />
      </IconButton>
      <IconButton label="Italic" active={all((e) => e.italic)} onClick={() => updateSelection({ italic: !all((e) => e.italic) })}>
        <Italic size={18} />
      </IconButton>
      <IconButton
        label="Underline"
        active={all((e) => e.underline)}
        onClick={() => updateSelection({ underline: !all((e) => e.underline) })}
      >
        <Underline size={18} />
      </IconButton>
      <IconButton
        label="Strikethrough"
        active={all((e) => e.strike)}
        onClick={() => updateSelection({ strike: !all((e) => e.strike) })}
      >
        <Strikethrough size={18} />
      </IconButton>
      <IconButton
        label="Uppercase"
        active={all((e) => e.uppercase)}
        onClick={() => updateSelection({ uppercase: !all((e) => e.uppercase) })}
      >
        <span className="glyph-label">aA</span>
      </IconButton>
      <IconButton
        label={`Alignment: ${first.align}`}
        onClick={() => updateSelection({ align: ALIGN_CYCLE[(ALIGN_CYCLE.indexOf(first.align) + 1) % 4] })}
      >
        <AlignIcon size={18} />
      </IconButton>
      <Popover
        trigger={({ toggle, ref, open }) => (
          <IconButton ref={ref} label="Spacing" active={open} onClick={toggle}>
            <SpacingIcon />
          </IconButton>
        )}
        className="panel-popover"
      >
        <Slider
          label="Letter spacing"
          value={Math.round((first.letterSpacing / first.fontSize) * 1000)}
          min={-200}
          max={800}
          step={10}
          onChange={(v) => updateSelection((el) => ({ letterSpacing: ((el as TextElement).fontSize * v) / 1000 }), 'letter-spacing')}
        />
        <Slider
          label="Line spacing"
          value={first.lineHeight}
          min={0.5}
          max={2.5}
          step={0.05}
          onChange={(lineHeight) => updateSelection({ lineHeight }, 'line-height')}
        />
      </Popover>
    </>
  );
}

function SpacingIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
      <path d="M4 4v16M20 4v16M9 8h6M9 12h6M9 16h6" />
    </svg>
  );
}

function FontSize({ value, onChange }: { value: number; onChange: (v: number) => void }) {
  const [draft, setDraft] = useState(fmt(value));
  useEffect(() => setDraft(fmt(value)), [value]);
  const commit = () => {
    const n = Number(draft);
    if (n > 0 && n < 2000) onChange(n);
    else setDraft(fmt(value));
  };
  const step = (dir: 1 | -1) => onChange(Math.max(1, Math.round(value) + dir));
  return (
    <div className="stepper" data-tip="Font size">
      <button type="button" aria-label="Decrease font size" onClick={() => step(-1)}>
        <Minus size={15} />
      </button>
      <input value={draft} onChange={(e) => setDraft(e.target.value)} onBlur={commit} onKeyDown={(e) => e.key === 'Enter' && commit()} />
      <button type="button" aria-label="Increase font size" onClick={() => step(1)}>
        <Plus size={15} />
      </button>
    </div>
  );
}

function fmt(n: number) {
  return String(Math.round(n * 10) / 10);
}

function ShapeControls({ els }: { els: ShapeElement[] }) {
  const first = els[0];
  const roundable = els.every((el) => el.shape === 'rect' || el.shape === 'rounded');
  return (
    <>
      <ColorPicker
        value={first.fill}
        allowTransparent
        onChange={(fill) => updateSelection({ fill }, 'fill')}
        trigger={({ toggle, ref }) => (
          <IconButton ref={ref} label="Colour" onClick={toggle}>
            <ColorDot color={first.fill} />
          </IconButton>
        )}
      />
      <Popover
        className="panel-popover"
        trigger={({ toggle, ref, open }) => (
          <IconButton ref={ref} label="Border style" active={open} onClick={toggle}>
            <span className="border-icon" style={{ borderColor: first.strokeWidth ? first.stroke : undefined }} />
          </IconButton>
        )}
      >
        <Slider
          label="Border weight"
          value={first.strokeWidth}
          min={0}
          max={60}
          onChange={(strokeWidth) => updateSelection({ strokeWidth }, 'stroke-width')}
        />
        {roundable && (
          <Slider
            label="Corner rounding"
            value={first.cornerRadius}
            min={0}
            max={Math.round(Math.min(first.width, first.height) / 2)}
            onChange={(cornerRadius) => updateSelection({ cornerRadius }, 'corner')}
          />
        )}
      </Popover>
      {first.strokeWidth > 0 && (
        <ColorPicker
          value={first.stroke}
          onChange={(stroke) => updateSelection({ stroke }, 'stroke')}
          trigger={({ toggle, ref }) => (
            <IconButton ref={ref} label="Border colour" onClick={toggle}>
              <span className="ring-dot" style={{ borderColor: first.stroke }} />
            </IconButton>
          )}
        />
      )}
    </>
  );
}

function LineControls({ els }: { els: LineElement[] }) {
  const first = els[0];
  const dashes: { id: LineDash; label: string }[] = [
    { id: 'solid', label: 'Solid' },
    { id: 'dashed', label: 'Dashed' },
    { id: 'dotted', label: 'Dotted' },
  ];
  return (
    <>
      <ColorPicker
        value={first.stroke}
        onChange={(stroke) => updateSelection({ stroke }, 'stroke')}
        trigger={({ toggle, ref }) => (
          <IconButton ref={ref} label="Line colour" onClick={toggle}>
            <ColorDot color={first.stroke} />
          </IconButton>
        )}
      />
      <Popover
        className="panel-popover"
        trigger={({ toggle, ref, open }) => (
          <IconButton ref={ref} label="Line style" active={open} onClick={toggle}>
            <SlidersHorizontal size={18} />
          </IconButton>
        )}
      >
        <div className="segmented">
          {dashes.map((d) => (
            <button key={d.id} type="button" className={first.dash === d.id ? 'is-active' : ''} onClick={() => updateSelection({ dash: d.id })}>
              {d.label}
            </button>
          ))}
        </div>
        <Slider
          label="Line weight"
          value={first.strokeWidth}
          min={1}
          max={60}
          onChange={(strokeWidth) => updateSelection({ strokeWidth, height: lineHitHeight(strokeWidth) }, 'stroke-width')}
        />
      </Popover>
      <IconButton label="Start arrow" active={first.startArrow} onClick={() => updateSelection({ startArrow: !first.startArrow })}>
        <ArrowLeft size={18} />
      </IconButton>
      <IconButton label="End arrow" active={first.endArrow} onClick={() => updateSelection({ endArrow: !first.endArrow })}>
        <ArrowRight size={18} />
      </IconButton>
    </>
  );
}

function ImageControls({ els }: { els: ImageElement[] }) {
  const first = els[0];
  return (
    <>
      <Popover
        className="panel-popover panel-popover--wide"
        trigger={({ toggle, ref, open }) => (
          <button ref={ref} className={`tool-btn${open ? ' is-active' : ''}`} onClick={toggle}>
            <SlidersHorizontal size={17} /> Adjust
          </button>
        )}
      >
        <Slider label="Brightness" value={first.brightness} min={-100} max={100} onChange={(brightness) => updateSelection({ brightness }, 'brightness')} />
        <Slider label="Contrast" value={first.contrast} min={-100} max={100} onChange={(contrast) => updateSelection({ contrast }, 'contrast')} />
        <Slider label="Saturation" value={first.saturation} min={-100} max={100} onChange={(saturation) => updateSelection({ saturation }, 'saturation')} />
        <Slider label="Blur" value={first.blur} min={0} max={100} onChange={(blur) => updateSelection({ blur }, 'blur')} />
        <Slider
          label="Corner rounding"
          value={first.cornerRadius}
          min={0}
          max={Math.round(Math.min(first.width, first.height) / 2)}
          onChange={(cornerRadius) => updateSelection({ cornerRadius }, 'corner')}
        />
        <label className="check">
          <input type="checkbox" checked={first.grayscale} onChange={(e) => updateSelection({ grayscale: e.target.checked })} />
          Black and white
        </label>
        <button
          type="button"
          className="btn btn--block"
          onClick={() => updateSelection({ brightness: 0, contrast: 0, saturation: 0, blur: 0, grayscale: false })}
        >
          Reset adjustments
        </button>
      </Popover>
      {els.length === 1 && (
        <button type="button" className="tool-btn" onClick={() => setContentMode(first.id)}>
          <Crop size={17} /> Crop
        </button>
      )}
      <IconButton label="Flip horizontal" active={first.flipX} onClick={() => updateSelection({ flipX: !first.flipX })}>
        <FlipHorizontal2 size={18} />
      </IconButton>
      <IconButton label="Flip vertical" active={first.flipY} onClick={() => updateSelection({ flipY: !first.flipY })}>
        <FlipVertical2 size={18} />
      </IconButton>
    </>
  );
}

function CropControls({ el }: { el: ImageElement }) {
  const zoom = Math.max(1, el.cropZoom);
  return (
    <div className="context-bar__group">
      <span className="context-bar__note">
        <Crop size={16} /> Drag the picture to reposition it
      </span>
      <span className="context-bar__divider" />
      <label className="inline-range">
        Zoom
        <input
          type="range"
          min={1}
          max={4}
          step={0.01}
          value={zoom}
          style={{ ['--fill' as string]: `${((zoom - 1) / 3) * 100}%` }}
          onChange={(e) => updateSelection({ cropZoom: Number(e.target.value) }, 'crop-zoom')}
        />
        <span className="inline-range__value">{Math.round(zoom * 100)}%</span>
      </label>
      <button type="button" className="tool-btn" onClick={() => updateSelection({ cropZoom: 1, focusX: 0.5, focusY: 0.5 })}>
        Reset
      </button>
      <button type="button" className="btn btn--primary btn--sm" onClick={() => setContentMode(null)}>
        <Check size={16} /> Done
      </button>
    </div>
  );
}

const FINISHES: { id: ModelFinish; label: string }[] = [
  { id: 'matte', label: 'Matte' },
  { id: 'glossy', label: 'Glossy' },
  { id: 'metal', label: 'Metal' },
];

function ModelControls({ els }: { els: ModelElement[] }) {
  const first = els[0];
  const builtin = els.every((el) => el.src.startsWith('builtin:'));
  const orbiting = useEditor((s) => s.contentId === first.id);

  return (
    <>
      {builtin && (
        <ColorPicker
          value={first.color}
          onChange={(color) => updateSelection({ color }, 'model-color')}
          trigger={({ toggle, ref }) => (
            <IconButton ref={ref} label="Colour" onClick={toggle}>
              <ColorDot color={first.color} />
            </IconButton>
          )}
        />
      )}
      {builtin && (
        <div className="segmented segmented--inline">
          {FINISHES.map((f) => (
            <button key={f.id} type="button" className={first.finish === f.id ? 'is-active' : ''} onClick={() => updateSelection({ finish: f.id })}>
              {f.label}
            </button>
          ))}
        </div>
      )}
      {els.length === 1 && (
        <button type="button" className={`tool-btn${orbiting ? ' is-active' : ''}`} onClick={() => setContentMode(orbiting ? null : first.id)}>
          <Rotate3d size={17} /> {orbiting ? 'Done turning' : 'Turn'}
        </button>
      )}
      <Popover
        className="panel-popover"
        trigger={({ toggle, ref, open }) => (
          <button ref={ref} className={`tool-btn${open ? ' is-active' : ''}`} onClick={toggle}>
            <SlidersHorizontal size={17} /> View
          </button>
        )}
      >
        <Slider label="Turn" value={Math.round(first.yaw)} min={-180} max={180} suffix="°" onChange={(yaw) => updateSelection({ yaw }, 'yaw')} />
        <Slider label="Tilt" value={Math.round(first.pitch)} min={-89} max={89} suffix="°" onChange={(pitch) => updateSelection({ pitch }, 'pitch')} />
        <Slider
          label="Zoom"
          value={Math.round(first.zoom * 100)}
          min={40}
          max={300}
          suffix="%"
          onChange={(v) => updateSelection({ zoom: v / 100 }, 'model-zoom')}
        />
        <button type="button" className="btn btn--block" onClick={() => updateSelection({ yaw: 30, pitch: 15, zoom: 1 })}>
          Reset view
        </button>
      </Popover>
    </>
  );
}

function CommonControls({ els, locked }: { els: DesignElement[]; locked: boolean }) {
  const opacity = els[0].opacity;
  const grouped = els.some((el) => el.groupId);
  const groupCount = new Set(els.map((el) => el.groupId ?? el.id)).size;

  return (
    <div className="context-bar__group context-bar__group--end">
      {grouped ? (
        <button className="tool-btn" onClick={ungroupSelection}>
          <Ungroup size={17} /> Ungroup
        </button>
      ) : (
        els.length > 1 && (
          <button className="tool-btn" onClick={groupSelection}>
            <Group size={17} /> Group
          </button>
        )
      )}
      <Popover
        align="end"
        className="panel-popover panel-popover--wide"
        trigger={({ toggle, ref, open }) => (
          <button ref={ref} className={`tool-btn${open ? ' is-active' : ''}`} onClick={toggle} disabled={locked}>
            Position
          </button>
        )}
      >
        <PositionPanel els={els} units={groupCount} />
      </Popover>
      <Popover
        align="end"
        className="panel-popover"
        trigger={({ toggle, ref, open }) => (
          <IconButton ref={ref} label="Transparency" active={open} onClick={toggle} disabled={locked}>
            <TransparencyIcon />
          </IconButton>
        )}
      >
        <Slider
          label="Transparency"
          value={Math.round(opacity * 100)}
          min={0}
          max={100}
          onChange={(v) => updateSelection({ opacity: v / 100 }, 'opacity')}
        />
      </Popover>
      <IconButton label={locked ? 'Unlock' : 'Lock'} active={locked} onClick={toggleLock}>
        {locked ? <Lock size={18} /> : <Unlock size={18} />}
      </IconButton>
      <IconButton label={`Duplicate (${MOD}D)`} onClick={duplicateSelection} disabled={locked}>
        <Copy size={18} />
      </IconButton>
      <IconButton label="Delete" onClick={deleteSelection} disabled={locked}>
        <Trash2 size={18} />
      </IconButton>
    </div>
  );
}

function TransparencyIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden>
      <rect x="3" y="3" width="18" height="18" rx="3" fill="none" stroke="currentColor" strokeWidth="2" />
      <path d="M3 12h9v9H6a3 3 0 0 1-3-3zM12 3h6a3 3 0 0 1 3 3v6h-9z" fill="currentColor" />
    </svg>
  );
}

function PositionPanel({ els, units }: { els: DesignElement[]; units: number }) {
  const single = els.length === 1 ? els[0] : null;
  const relative = units > 1 ? 'selection' : 'page';
  return (
    <div className="position-panel">
      <h4>Arrange</h4>
      <div className="grid-2">
        <ActionBtn icon={<ArrowUpToLine size={16} />} onClick={() => arrange('forward')}>Forward</ActionBtn>
        <ActionBtn icon={<ArrowDownToLine size={16} />} onClick={() => arrange('backward')}>Backward</ActionBtn>
        <ActionBtn icon={<BringToFront size={16} />} onClick={() => arrange('front')}>To front</ActionBtn>
        <ActionBtn icon={<SendToBack size={16} />} onClick={() => arrange('back')}>To back</ActionBtn>
      </div>

      <h4>Align to {relative}</h4>
      <div className="grid-2">
        <ActionBtn icon={<AlignVerticalJustifyStart size={16} />} onClick={() => align('top')}>Top</ActionBtn>
        <ActionBtn icon={<AlignHorizontalJustifyStart size={16} />} onClick={() => align('left')}>Left</ActionBtn>
        <ActionBtn icon={<AlignVerticalJustifyCenter size={16} />} onClick={() => align('middle')}>Middle</ActionBtn>
        <ActionBtn icon={<AlignHorizontalJustifyCenter size={16} />} onClick={() => align('center')}>Centre</ActionBtn>
        <ActionBtn icon={<AlignVerticalJustifyEnd size={16} />} onClick={() => align('bottom')}>Bottom</ActionBtn>
        <ActionBtn icon={<AlignHorizontalJustifyEnd size={16} />} onClick={() => align('right')}>Right</ActionBtn>
      </div>

      {units >= 3 && (
        <>
          <h4>Spacing</h4>
          <div className="grid-2">
            <ActionBtn icon={<AlignVerticalSpaceAround size={16} />} onClick={() => distribute('y')}>Vertically</ActionBtn>
            <ActionBtn icon={<AlignHorizontalSpaceAround size={16} />} onClick={() => distribute('x')}>Horizontally</ActionBtn>
          </div>
        </>
      )}

      {single && (
        <>
          <h4>Size and position</h4>
          <div className="grid-2">
            <NumberField label="W" value={single.width} onChange={(width) => updateSelection({ width: Math.max(4, width) })} />
            <NumberField
              label="H"
              value={single.height}
              disabled={single.type === 'text' || single.type === 'line'}
              onChange={(height) => updateSelection({ height })}
            />
            <NumberField label="X" value={single.x} onChange={(x) => updateSelection({ x })} />
            <NumberField label="Y" value={single.y} onChange={(y) => updateSelection({ y })} />
            <NumberField label="Rotate" suffix="°" value={single.rotation} onChange={(rotation) => updateSelection({ rotation })} />
          </div>
        </>
      )}
    </div>
  );
}

function ActionBtn({ icon, children, onClick }: { icon: ReactNode; children: ReactNode; onClick: () => void }) {
  return (
    <button type="button" className="action-btn" onClick={onClick}>
      {icon}
      {children}
    </button>
  );
}

function NumberField({
  label,
  value,
  onChange,
  suffix,
  disabled,
}: {
  label: string;
  value: number;
  onChange: (v: number) => void;
  suffix?: string;
  disabled?: boolean;
}) {
  const [draft, setDraft] = useState(fmt(value));
  useEffect(() => setDraft(fmt(value)), [value]);
  const commit = () => {
    const n = Number(draft);
    if (Number.isFinite(n)) onChange(n);
    else setDraft(fmt(value));
  };
  return (
    <label className={`number-field${disabled ? ' is-disabled' : ''}`}>
      <span>{label}</span>
      <input
        value={draft}
        disabled={disabled}
        onChange={(e) => setDraft(e.target.value)}
        onBlur={commit}
        onKeyDown={(e) => e.key === 'Enter' && commit()}
      />
      {suffix}
    </label>
  );
}

function Divider() {
  return <span className="context-bar__divider" />;
}
