import { Dialog } from '../ui/Dialog';
import { MOD } from './shortcuts';

const ROWS: [string, string][] = [
  ['Add a text box', 'T'],
  ['Edit selected text', 'Enter'],
  ['Undo', `${MOD}Z`],
  ['Redo', `⇧${MOD}Z`],
  ['Copy / Paste', `${MOD}C / ${MOD}V`],
  ['Duplicate', `${MOD}D`],
  ['Delete', 'Delete'],
  ['Select all', `${MOD}A`],
  ['Group / Ungroup', `${MOD}G / ⇧${MOD}G`],
  ['Bring forward / Send backward', `${MOD}] / ${MOD}[`],
  ['Move', 'Arrow keys (Shift for 10px)'],
  ['Add to selection', 'Shift + click'],
  ['Crop a picture', 'Double-click it, then drag'],
  ['Turn a 3D model', 'Double-click it, then drag'],
  ['Finish cropping or turning', 'Enter or Esc'],
  ['Zoom in / out', `${MOD}+ / ${MOD}−`],
  ['Fit to screen', `${MOD}0`],
  ['Deselect', 'Esc'],
];

export function ShortcutsDialog({ onClose }: { onClose: () => void }) {
  return (
    <Dialog title="Keyboard shortcuts" onClose={onClose}>
      <dl className="shortcut-list">
        {ROWS.map(([label, keys]) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>
              <kbd>{keys}</kbd>
            </dd>
          </div>
        ))}
      </dl>
    </Dialog>
  );
}
