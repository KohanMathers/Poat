import { useEffect, useState } from 'react';
import { api, ApiError } from '../lib/api';
import { fontsInDoc } from '../lib/elements';
import { loadFonts } from '../lib/fonts';
import { navigate } from '../lib/router';
import { loadAssets } from './assets';
import { useAutosave } from './autosave';
import { ContextBar } from './ContextBar';
import { ContextMenu } from './ContextMenu';
import { EditorDialogs, TopLeftIsland, TopRightIsland } from './Header';
import { useShortcuts } from './shortcuts';
import { SidePanel } from './SidePanel';
import { loadDesign, useEditor } from './store';
import { Workspace } from './Workspace';

export function Editor({ id }: { id: string }) {
  const [state, setState] = useState<'loading' | 'ready' | 'missing' | 'error'>('loading');

  useEffect(() => {
    let live = true;
    setState('loading');
    Promise.all([api.getDesign(id), loadAssets()])
      .then(async ([design]) => {
        await Promise.race([loadFonts(fontsInDoc(design.doc)), new Promise((r) => setTimeout(r, 2500))]);
        if (!live) return;
        loadDesign(design);
        setState('ready');
      })
      .catch((err) => live && setState(err instanceof ApiError && err.status === 404 ? 'missing' : 'error'));
    return () => {
      live = false;
    };
  }, [id]);

  if (state === 'loading') return <div className="screen-message">Opening your design…</div>;
  if (state === 'missing')
    return (
      <div className="screen-message">
        <p>That design doesn’t exist, or it belongs to someone else.</p>
        <button className="btn btn--primary" onClick={() => navigate('/')}>
          Back to home
        </button>
      </div>
    );
  if (state === 'error')
    return (
      <div className="screen-message">
        <p>Couldn’t reach the server. Check it’s running and try again.</p>
        <button className="btn btn--primary" onClick={() => location.reload()}>
          Try again
        </button>
      </div>
    );

  return <EditorShell />;
}

function EditorShell() {
  const title = useEditor((s) => s.title);
  const panel = useEditor((s) => s.panel);
  useShortcuts();
  useAutosave();

  useEffect(() => {
    document.title = `${title || 'Untitled design'} · Poat`;
    return () => {
      document.title = 'Poat';
    };
  }, [title]);

  return (
    <div className={`editor${panel ? ' has-drawer' : ''}`}>
      <Workspace />
      <TopLeftIsland />
      <TopRightIsland />
      <SidePanel />
      <ContextBar />
      <ContextMenu />
      <EditorDialogs />
    </div>
  );
}
