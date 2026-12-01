import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { create } from 'zustand';
import { createPortal } from 'react-dom';
import {
  ArrowDownToLine,
  ArrowUpToLine,
  ClipboardPaste,
  Copy,
  CopyPlus,
  Group,
  Lock,
  Scissors,
  Trash2,
  Ungroup,
  Unlock,
} from 'lucide-react';
import { MenuItem } from '../ui/Popover';
import {
  arrange,
  copySelection,
  cutSelection,
  deleteSelection,
  duplicateSelection,
  groupSelection,
  hasClipboard,
  paste,
  selectedElements,
  toggleLock,
  ungroupSelection,
  useEditor,
} from './store';
import { MOD } from './shortcuts';

const useMenu = create<{ at: { x: number; y: number } | null }>(() => ({ at: null }));

export function openContextMenu(x: number, y: number) {
  useMenu.setState({ at: { x, y } });
}

export function ContextMenu() {
  const at = useMenu((s) => s.at);
  useEditor((s) => s.selection);
  const ref = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState({ left: 0, top: 0 });

  useLayoutEffect(() => {
    if (!at || !ref.current) return;
    const r = ref.current.getBoundingClientRect();
    setPos({ left: Math.min(at.x, innerWidth - r.width - 8), top: Math.min(at.y, innerHeight - r.height - 8) });
  }, [at]);

  useEffect(() => {
    if (!at) return;
    const close = (e: Event) => {
      if (e.type === 'pointerdown' && ref.current?.contains(e.target as Node)) return;
      useMenu.setState({ at: null });
    };
    window.addEventListener('pointerdown', close, true);
    window.addEventListener('blur', close);
    window.addEventListener('resize', close);
    return () => {
      window.removeEventListener('pointerdown', close, true);
      window.removeEventListener('blur', close);
      window.removeEventListener('resize', close);
    };
  }, [at]);

  if (!at) return null;

  const els = selectedElements();
  const has = els.length > 0;
  const grouped = els.some((el) => el.groupId);
  const locked = has && els.every((el) => el.locked);
  const run = (fn: () => void) => () => {
    fn();
    useMenu.setState({ at: null });
  };

  return createPortal(
    <div ref={ref} className="popover context-menu" style={pos} onContextMenu={(e) => e.preventDefault()}>
      <MenuItem icon={<Copy size={16} />} hint={`${MOD}C`} disabled={!has} onClick={run(copySelection)}>
        Copy
      </MenuItem>
      <MenuItem icon={<Scissors size={16} />} hint={`${MOD}X`} disabled={!has} onClick={run(cutSelection)}>
        Cut
      </MenuItem>
      <MenuItem icon={<ClipboardPaste size={16} />} hint={`${MOD}V`} disabled={!hasClipboard()} onClick={run(paste)}>
        Paste
      </MenuItem>
      <MenuItem icon={<CopyPlus size={16} />} hint={`${MOD}D`} disabled={!has} onClick={run(duplicateSelection)}>
        Duplicate
      </MenuItem>
      <MenuItem icon={<Trash2 size={16} />} hint="Del" disabled={!has} onClick={run(deleteSelection)}>
        Delete
      </MenuItem>
      <hr />
      <MenuItem icon={<ArrowUpToLine size={16} />} hint={`${MOD}]`} disabled={!has} onClick={run(() => arrange('forward'))}>
        Bring forward
      </MenuItem>
      <MenuItem icon={<ArrowDownToLine size={16} />} hint={`${MOD}[`} disabled={!has} onClick={run(() => arrange('backward'))}>
        Send backward
      </MenuItem>
      <hr />
      {grouped ? (
        <MenuItem icon={<Ungroup size={16} />} hint={`⇧${MOD}G`} onClick={run(ungroupSelection)}>
          Ungroup
        </MenuItem>
      ) : (
        <MenuItem icon={<Group size={16} />} hint={`${MOD}G`} disabled={els.length < 2} onClick={run(groupSelection)}>
          Group
        </MenuItem>
      )}
      <MenuItem icon={locked ? <Unlock size={16} /> : <Lock size={16} />} disabled={!has} onClick={run(toggleLock)}>
        {locked ? 'Unlock' : 'Lock'}
      </MenuItem>
    </div>,
    document.body,
  );
}
