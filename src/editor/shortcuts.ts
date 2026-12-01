import { useEffect } from 'react';
import { createImage, createText } from '../lib/elements';
import { uploadImage } from './assets';
import { zoomToFit } from './Workspace';
import {
  activePage,
  addElements,
  arrange,
  clearSelection,
  copySelection,
  cutSelection,
  deleteSelection,
  duplicateSelection,
  groupSelection,
  nudge,
  paste,
  redo,
  selectAll,
  selectedElements,
  setContentMode,
  setZoom,
  startEditing,
  undo,
  ungroupSelection,
  updateElements,
  useEditor,
} from './store';

export const IS_MAC = typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform);
export const MOD = IS_MAC ? '⌘' : 'Ctrl+';

function isTyping(target: EventTarget | null) {
  const el = target as HTMLElement | null;
  if (!el) return false;
  return el.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(el.tagName);
}

export function useShortcuts() {
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (isTyping(e.target)) return;
      const mod = e.metaKey || e.ctrlKey;
      const key = e.key.toLowerCase();
      const s = useEditor.getState();
      const hasSelection = s.selection.length > 0;

      const handled = () => e.preventDefault();

      if (mod && key === 'z') return handled(), e.shiftKey ? redo() : undo();
      if (mod && key === 'y') return handled(), redo();
      if (mod && key === 'a') return handled(), selectAll();
      if (mod && key === 'd') return handled(), duplicateSelection();
      if (mod && key === 'c' && hasSelection) return copySelection();
      if (mod && key === 'x' && hasSelection) return handled(), cutSelection();
      if (mod && (key === 'b' || key === 'i' || key === 'u')) {
        const texts = selectedElements().filter((el) => el.type === 'text');
        if (!texts.length) return;
        handled();
        const prop = ({ b: 'bold', i: 'italic', u: 'underline' } as const)[key];
        const on = !texts.every((el) => el[prop]);
        return updateElements(texts.map((el) => el.id), { [prop]: on });
      }
      if (mod && key === 'g') return handled(), e.shiftKey ? ungroupSelection() : groupSelection();
      if (mod && key === ']') return handled(), arrange(e.altKey ? 'front' : 'forward');
      if (mod && key === '[') return handled(), arrange(e.altKey ? 'back' : 'backward');
      if (mod && (key === '=' || key === '+')) return handled(), setZoom(s.zoom * 1.2);
      if (mod && key === '-') return handled(), setZoom(s.zoom / 1.2);
      if (mod && key === '0') return handled(), zoomToFit();
      if (mod) return;

      if ((key === 'delete' || key === 'backspace') && hasSelection) return handled(), deleteSelection();
      if (key === 'escape') return s.contentId ? setContentMode(null) : clearSelection();
      if (key === 'enter' && s.contentId) return handled(), setContentMode(null);
      if (key === 'enter' && s.selection.length === 1) {
        const el = selectedElements()[0];
        if (el?.type === 'text' && !el.locked) return handled(), startEditing(el.id);
      }
      if (key === 't') {
        handled();
        const text = createText(s, 'plain');
        addElements([text]);
        return startEditing(text.id);
      }

      const step = e.shiftKey ? 10 : 1;
      const arrows: Record<string, [number, number]> = {
        arrowleft: [-step, 0],
        arrowright: [step, 0],
        arrowup: [0, -step],
        arrowdown: [0, step],
      };
      if (arrows[key] && hasSelection) return handled(), nudge(...arrows[key]);
    }

    async function onPaste(e: ClipboardEvent) {
      if (isTyping(e.target)) return;
      const files = [...(e.clipboardData?.files ?? [])].filter((f) => f.type.startsWith('image/'));
      if (files.length) {
        e.preventDefault();
        const s = useEditor.getState();
        const pageId = activePage(s).id;
        for (const file of files) {
          const up = await uploadImage(file);
          addElements([createImage(s, up.url, up.width ?? 512, up.height ?? 512)], pageId);
        }
        return;
      }
      if (paste()) e.preventDefault();
    }

    window.addEventListener('keydown', onKey);
    window.addEventListener('paste', onPaste);
    return () => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('paste', onPaste);
    };
  }, []);
}
