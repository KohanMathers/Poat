import { useState } from 'react';
import { Box, Image, Lock, Minus, Shapes, Type, Unlock } from 'lucide-react';
import { describeElement } from '../../lib/elements';
import type { DesignElement } from '../../lib/types';
import { activePage, reorderElement, select, toggleSelect, updateElements, useEditor } from '../store';

const ICONS = { text: Type, shape: Shapes, line: Minus, image: Image, model: Box };

export function LayersPanel() {
  const page = useEditor((s) => activePage(s));
  const pages = useEditor((s) => s.pages);
  const selection = useEditor((s) => s.selection);
  const [dragId, setDragId] = useState<string | null>(null);
  const [overIndex, setOverIndex] = useState<number | null>(null);

  if (!page) return null;
  const items = [...page.elements].reverse();
  const pageNumber = pages.indexOf(page) + 1;

  function drop(targetVisualIndex: number) {
    if (!dragId) return;
    const toIndex = page.elements.length - 1 - targetVisualIndex;
    reorderElement(dragId, Math.max(0, toIndex));
    setDragId(null);
    setOverIndex(null);
  }

  return (
    <div className="panel">
      <p className="panel__hint">Page {pageNumber}, front to back. Drag to reorder.</p>
      <div className="panel__scroll">
        {!items.length && <p className="empty-note">This page is empty. Add something from Elements or Text.</p>}
        <ul className="layer-list">
          {items.map((el, i) => (
            <LayerRow
              key={el.id}
              el={el}
              selected={selection.includes(el.id)}
              over={overIndex === i && dragId !== el.id}
              onDragStart={() => setDragId(el.id)}
              onDragOver={() => setOverIndex(i)}
              onDrop={() => drop(i)}
            />
          ))}
        </ul>
      </div>
    </div>
  );
}

function LayerRow({
  el,
  selected,
  over,
  onDragStart,
  onDragOver,
  onDrop,
}: {
  el: DesignElement;
  selected: boolean;
  over: boolean;
  onDragStart: () => void;
  onDragOver: () => void;
  onDrop: () => void;
}) {
  const Icon = ICONS[el.type];
  return (
    <li
      className={`layer-row${selected ? ' is-selected' : ''}${over ? ' is-over' : ''}`}
      draggable
      onDragStart={(e) => {
        e.dataTransfer.effectAllowed = 'move';
        onDragStart();
      }}
      onDragOver={(e) => {
        e.preventDefault();
        onDragOver();
      }}
      onDrop={(e) => {
        e.preventDefault();
        onDrop();
      }}
      onClick={(e) => (e.shiftKey ? toggleSelect(el.id) : select([el.id]))}
    >
      <span className="layer-row__preview">
        {el.type === 'image' ? <img src={el.src} alt="" /> : <Icon size={16} />}
      </span>
      <span className="layer-row__label" style={el.type === 'text' ? { fontFamily: `"${el.fontFamily}"` } : undefined}>
        {describeElement(el)}
      </span>
      {el.groupId && <span className="layer-row__tag">Group</span>}
      <button
        type="button"
        className={`icon-btn icon-btn--sm layer-row__lock${el.locked ? ' is-on' : ''}`}
        aria-label={el.locked ? 'Unlock' : 'Lock'}
        onClick={(e) => {
          e.stopPropagation();
          updateElements([el.id], { locked: !el.locked });
        }}
      >
        {el.locked ? <Lock size={14} /> : <Unlock size={14} />}
      </button>
    </li>
  );
}
