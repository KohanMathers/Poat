import { useEffect, useLayoutEffect, useRef } from 'react';
import type { TextElement } from '../lib/types';
import { deleteSelection, select, stopEditing, updateElements } from './store';

export function TextEditor({ el, zoom }: { el: TextElement; zoom: number }) {
  const ref = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    const ta = ref.current;
    if (!ta) return;
    ta.focus();
    ta.select();
  }, []);

  useLayoutEffect(() => {
    const ta = ref.current;
    if (!ta) return;
    ta.style.height = '0px';
    ta.style.height = `${ta.scrollHeight}px`;
  });

  function finish() {
    stopEditing();
    if (!el.text.trim()) {
      select([el.id]);
      deleteSelection();
    }
  }

  return (
    <textarea
      ref={ref}
      className="text-editor"
      value={el.text}
      spellCheck
      onChange={(e) => updateElements([el.id], { text: e.target.value }, `text:${el.id}`)}
      onBlur={finish}
      onKeyDown={(e) => {
        e.stopPropagation();
        if (e.key === 'Escape') {
          e.preventDefault();
          finish();
          select([el.id]);
        }
      }}
      style={{
        left: el.x * zoom,
        top: el.y * zoom,
        width: el.width * zoom,
        transform: el.rotation ? `rotate(${el.rotation}deg)` : undefined,
        fontFamily: `"${el.fontFamily}"`,
        fontSize: el.fontSize * zoom,
        fontWeight: el.bold ? 700 : 400,
        fontStyle: el.italic ? 'italic' : 'normal',
        textDecoration: [el.underline && 'underline', el.strike && 'line-through'].filter(Boolean).join(' ') || 'none',
        textTransform: el.uppercase ? 'uppercase' : 'none',
        textAlign: el.align,
        lineHeight: el.lineHeight,
        letterSpacing: el.letterSpacing * zoom,
        color: el.fill,
        opacity: el.opacity,
      }}
    />
  );
}
