import { useState } from 'react';
import { Check, Copy, ExternalLink } from 'lucide-react';
import { api } from '../lib/api';
import { setShareId, useEditor } from './store';
import { flushSave } from './autosave';

export function SharePanel() {
  const id = useEditor((s) => s.id);
  const shareId = useEditor((s) => s.shareId);
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState('');
  const link = shareId ? `${location.origin}/s/${shareId}` : '';

  async function toggle(enabled: boolean) {
    setBusy(true);
    setError('');
    try {
      if (enabled) await flushSave();
      const res = await api.setSharing(id, enabled);
      setShareId(res.shareId);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(link);
    } catch {
      const input = document.querySelector<HTMLInputElement>('.share-link input');
      input?.select();
      document.execCommand('copy');
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 1600);
  }

  return (
    <div className="share-panel">
      <h3>Share</h3>
      <label className="switch-row">
        <span>
          <strong>View-only link</strong>
          <span className="muted small">Anyone with the link can see this design. They can’t edit it.</span>
        </span>
        <input type="checkbox" className="switch" checked={!!shareId} disabled={busy} onChange={(e) => toggle(e.target.checked)} />
      </label>

      {shareId && (
        <>
          <div className="share-link">
            <input readOnly value={link} onFocus={(e) => e.target.select()} />
            <button type="button" className="btn btn--primary" onClick={copy}>
              {copied ? <Check size={16} /> : <Copy size={16} />}
              {copied ? 'Copied' : 'Copy'}
            </button>
          </div>
          <a className="link small" href={link} target="_blank" rel="noreferrer">
            Open the shared view <ExternalLink size={12} />
          </a>
          <p className="muted small">Edits show up on the link as soon as they’re saved. Turn the link off to stop sharing; turning it back on makes a new link.</p>
        </>
      )}
      {error && <p className="form-error">{error}</p>}
    </div>
  );
}
