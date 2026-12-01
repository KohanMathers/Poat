import { useEffect } from 'react';
import { api } from '../lib/api';
import { renderThumbnail } from './exporter';
import { setSaveStatus, useEditor } from './store';

const DELAY = 900;
const THUMB_EVERY = 8000;

let timer: ReturnType<typeof setTimeout> | undefined;
let inflight: Promise<void> | null = null;
let savedRevision = 0;
let lastThumbAt = 0;

async function save() {
  const s = useEditor.getState();
  if (s.revision === savedRevision || !s.id) return;
  const revision = s.revision;
  setSaveStatus('saving');

  let thumbnail: string | null | undefined;
  if (Date.now() - lastThumbAt > THUMB_EVERY) {
    thumbnail = renderThumbnail();
    lastThumbAt = Date.now();
  }

  try {
    await api.updateDesign(s.id, {
      title: s.title,
      width: s.width,
      height: s.height,
      doc: { version: 1, pages: s.pages },
      ...(thumbnail !== undefined ? { thumbnail } : {}),
    });
    savedRevision = revision;
    setSaveStatus(useEditor.getState().revision === revision ? 'saved' : 'dirty');
  } catch (err) {
    console.error(err);
    setSaveStatus('error');
    schedule(5000);
  }
}

function schedule(delay = DELAY) {
  clearTimeout(timer);
  timer = setTimeout(() => {
    inflight = (inflight ?? Promise.resolve()).then(save).finally(() => {
      inflight = null;
      if (useEditor.getState().revision !== savedRevision) schedule();
    });
  }, delay);
}

export async function flushSave() {
  clearTimeout(timer);
  await inflight;
  lastThumbAt = 0;
  await save();
}

export function useAutosave() {
  useEffect(() => {
    savedRevision = useEditor.getState().revision;
    lastThumbAt = 0;
    const unsub = useEditor.subscribe((s, prev) => {
      if (s.revision !== prev.revision) schedule();
    });
    const onUnload = (e: BeforeUnloadEvent) => {
      if (useEditor.getState().revision !== savedRevision) {
        save();
        e.preventDefault();
      }
    };
    window.addEventListener('beforeunload', onUnload);
    return () => {
      unsub();
      window.removeEventListener('beforeunload', onUnload);
      clearTimeout(timer);
    };
  }, []);
}
