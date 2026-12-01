import { forwardRef } from 'react';
import { create } from 'zustand';
import { Check, ChevronDown, Copy, Download, FilePlus, House, Keyboard, Link2, Maximize2, Minus, Plus, Redo2, Undo2 } from 'lucide-react';
import { navigate } from '../lib/router';
import { api } from '../lib/api';
import { IconButton } from '../ui/IconButton';
import { LogoMark } from '../ui/Logo';
import { MenuItem, Popover } from '../ui/Popover';
import { UserMenu } from '../ui/UserMenu';
import { DownloadPanel } from './DownloadPanel';
import { SharePanel } from './SharePanel';
import { ResizeDialog } from './ResizeDialog';
import { ShortcutsDialog } from './ShortcutsDialog';
import { redo, setTitle, setZoom, undo, useEditor } from './store';
import { flushSave } from './autosave';
import { fitZoom, zoomToFit } from './Workspace';
import { MOD } from './shortcuts';

type DialogId = 'resize' | 'shortcuts' | null;
const useDialog = create<{ open: DialogId }>(() => ({ open: null }));
export const openDialog = (open: DialogId) => useDialog.setState({ open });

export function EditorDialogs() {
  const open = useDialog((s) => s.open);
  const close = () => openDialog(null);
  if (open === 'resize') return <ResizeDialog onClose={close} />;
  if (open === 'shortcuts') return <ShortcutsDialog onClose={close} />;
  return null;
}

export function TopLeftIsland() {
  const title = useEditor((s) => s.title);

  async function makeCopy() {
    await flushSave();
    const copy = await api.copyDesign(useEditor.getState().id);
    window.open(`/design/${copy.id}`, '_blank');
  }

  return (
    <div className="island island--tl">
      <Popover
        className="menu"
        trigger={({ toggle, ref, open }) => (
          <button ref={ref} className={`brand-btn${open ? ' is-open' : ''}`} onClick={toggle} aria-label="Menu">
            <LogoMark size={30} />
            <ChevronDown size={14} />
          </button>
        )}
      >
        {(close) => (
          <>
            <MenuItem icon={<House size={16} />} onClick={() => (close(), flushSave().finally(() => navigate('/')))}>
              All designs
            </MenuItem>
            <MenuItem icon={<FilePlus size={16} />} onClick={() => (close(), window.open('/?new=1', '_blank'))}>
              New design
            </MenuItem>
            <MenuItem icon={<Copy size={16} />} onClick={() => (close(), makeCopy())}>
              Make a copy
            </MenuItem>
            <MenuItem icon={<Maximize2 size={16} />} onClick={() => (close(), openDialog('resize'))}>
              Resize
            </MenuItem>
            <hr />
            <MenuItem icon={<Keyboard size={16} />} onClick={() => (close(), openDialog('shortcuts'))}>
              Keyboard shortcuts
            </MenuItem>
          </>
        )}
      </Popover>
      <span className="island__divider" />
      <input
        className="title-input"
        value={title}
        aria-label="Design title"
        size={Math.max(8, Math.min(title.length + 1, 32))}
        onChange={(e) => setTitle(e.target.value)}
        onKeyDown={(e) => e.key === 'Enter' && (e.target as HTMLInputElement).blur()}
      />
      <SaveIndicator />
    </div>
  );
}

export function TopRightIsland() {
  const canUndo = useEditor((s) => s.past.length > 0);
  const canRedo = useEditor((s) => s.future.length > 0);

  return (
    <div className="island-row island-row--tr">
      <div className="island">
        <IconButton label={`Undo (${MOD}Z)`} disabled={!canUndo} onClick={undo}>
          <Undo2 size={18} />
        </IconButton>
        <IconButton label={`Redo (⇧${MOD}Z)`} disabled={!canRedo} onClick={redo}>
          <Redo2 size={18} />
        </IconButton>
        <span className="island__divider" />
        <ZoomControl />
      </div>
      <Popover
        align="end"
        className="share-popover"
        trigger={({ toggle, ref }) => <ShareButton ref={ref} onClick={toggle} />}
      >
        <SharePanel />
      </Popover>
      <Popover
        align="end"
        className="download-popover"
        trigger={({ toggle, ref }) => (
          <button ref={ref} className="btn btn--pop" onClick={toggle}>
            <Download size={17} /> Download
          </button>
        )}
      >
        {(close) => <DownloadPanel onDone={close} />}
      </Popover>
      <UserMenu />
    </div>
  );
}

const STEPS = [0.1, 0.25, 0.5, 0.75, 1, 1.5, 2, 3];

function ZoomControl() {
  const zoom = useEditor((s) => s.zoom);
  return (
    <div className="zoom">
      <IconButton label={`Zoom out (${MOD}−)`} size="sm" onClick={() => setZoom(zoom / 1.2)}>
        <Minus size={15} />
      </IconButton>
      <Popover
        align="center"
        className="menu zoom-menu"
        trigger={({ toggle, ref }) => (
          <button ref={ref} className="zoom__value" onClick={toggle}>
            {Math.round(zoom * 100)}%
          </button>
        )}
      >
        {(close) => (
          <>
            <button className="menu-item" onClick={() => (zoomToFit(), close())}>
              <span className="menu-item__label">Fit to screen</span>
              {Math.abs(zoom - fitZoom()) < 0.005 && <Check size={15} />}
            </button>
            <hr />
            {STEPS.map((z) => (
              <button key={z} className="menu-item" onClick={() => (setZoom(z), close())}>
                <span className="menu-item__label">{Math.round(z * 100)}%</span>
                {Math.abs(zoom - z) < 0.005 && <Check size={15} />}
              </button>
            ))}
          </>
        )}
      </Popover>
      <IconButton label={`Zoom in (${MOD}+)`} size="sm" onClick={() => setZoom(zoom * 1.2)}>
        <Plus size={15} />
      </IconButton>
    </div>
  );
}

function SaveIndicator() {
  const status = useEditor((s) => s.saveStatus);
  const label = { saved: 'Saved', dirty: 'Saving', saving: 'Saving', error: 'Not saved' }[status];
  return (
    <span className={`save-state is-${status}`} aria-live="polite">
      <i />
      {label}
    </span>
  );
}

const ShareButton = forwardRef<HTMLButtonElement, { onClick: () => void }>(function ShareButton({ onClick }, ref) {
  const shared = useEditor((s) => !!s.shareId);
  return (
    <button ref={ref} className="btn btn--island" onClick={onClick}>
      <Link2 size={17} /> Share
      {shared && <span className="live-dot" aria-label="Link is on" />}
    </button>
  );
});
