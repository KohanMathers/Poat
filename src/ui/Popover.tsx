import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';

interface Props {
  trigger: (props: { open: boolean; toggle: () => void; ref: (el: HTMLElement | null) => void }) => ReactNode;
  children: ReactNode | ((close: () => void) => ReactNode);
  align?: 'start' | 'end' | 'center';
  className?: string;
}

export function Popover({ trigger, children, align = 'start', className = '' }: Props) {
  const [open, setOpen] = useState(false);
  const anchor = useRef<HTMLElement | null>(null);
  const panel = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState({ top: 0, left: 0 });

  useLayoutEffect(() => {
    if (!open || !anchor.current || !panel.current) return;
    const a = anchor.current.getBoundingClientRect();
    const p = panel.current.getBoundingClientRect();
    let left = align === 'end' ? a.right - p.width : align === 'center' ? a.left + a.width / 2 - p.width / 2 : a.left;
    left = Math.max(8, Math.min(left, window.innerWidth - p.width - 8));
    let top = a.bottom + 8;
    if (top + p.height > window.innerHeight - 8) top = Math.max(8, a.top - p.height - 8);
    setPos({ top, left });
  }, [open, align]);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      const t = e.target as Node;
      if (panel.current?.contains(t) || anchor.current?.contains(t)) return;
      setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      e.stopImmediatePropagation();
      setOpen(false);
    };
    window.addEventListener('pointerdown', onDown, true);
    window.addEventListener('keydown', onKey, true);
    return () => {
      window.removeEventListener('pointerdown', onDown, true);
      window.removeEventListener('keydown', onKey, true);
    };
  }, [open]);

  const close = () => setOpen(false);

  return (
    <>
      {trigger({ open, toggle: () => setOpen((o) => !o), ref: (el) => (anchor.current = el) })}
      {open &&
        createPortal(
          <div ref={panel} className={`popover ${className}`} style={pos} onKeyDown={(e) => e.stopPropagation()}>
            {typeof children === 'function' ? children(close) : children}
          </div>,
          document.body,
        )}
    </>
  );
}

export function MenuItem({
  icon,
  children,
  hint,
  danger,
  disabled,
  onClick,
}: {
  icon?: ReactNode;
  children: ReactNode;
  hint?: string;
  danger?: boolean;
  disabled?: boolean;
  onClick: () => void;
}) {
  return (
    <button type="button" className={`menu-item${danger ? ' is-danger' : ''}`} disabled={disabled} onClick={onClick}>
      <span className="menu-item__icon">{icon}</span>
      <span className="menu-item__label">{children}</span>
      {hint && <kbd>{hint}</kbd>}
    </button>
  );
}
