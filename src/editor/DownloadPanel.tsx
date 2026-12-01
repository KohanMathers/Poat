import { useState } from 'react';
import { Download, Loader2 } from 'lucide-react';
import { Slider } from '../ui/Slider';
import { exportDesign, type ExportFormat } from './exporter';
import { useEditor } from './store';

const FORMATS: { id: ExportFormat; label: string; note: string }[] = [
  { id: 'png', label: 'PNG', note: 'Sharp images, supports transparency' },
  { id: 'jpg', label: 'JPG', note: 'Smaller files, good for photos' },
  { id: 'pdf', label: 'PDF', note: 'Best for printing and documents' },
];

export function DownloadPanel({ onDone }: { onDone: () => void }) {
  const width = useEditor((s) => s.width);
  const height = useEditor((s) => s.height);
  const pages = useEditor((s) => s.pages);
  const activePageId = useEditor((s) => s.activePageId);

  const [format, setFormat] = useState<ExportFormat>('png');
  const [scale, setScale] = useState(width * height > 2_000_000 ? 1 : 2);
  const [transparent, setTransparent] = useState(false);
  const [quality, setQuality] = useState(90);
  const [which, setWhich] = useState<'all' | 'current'>('all');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function run() {
    setBusy(true);
    setError('');
    try {
      await exportDesign({
        format,
        scale,
        transparent,
        quality: quality / 100,
        pageIds: which === 'all' ? pages.map((p) => p.id) : [activePageId],
      });
      onDone();
    } catch (err) {
      console.error(err);
      setError('The export didn’t work. If the design uses images from another site, try uploading them instead.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="download-panel">
      <h3>Download</h3>

      <div className="field">
        <span className="field__label">File type</span>
        <div className="format-list">
          {FORMATS.map((f) => (
            <button key={f.id} type="button" className={`format${format === f.id ? ' is-active' : ''}`} onClick={() => setFormat(f.id)}>
              <strong>{f.label}</strong>
              <span>{f.note}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="field">
        <Slider label="Size" value={scale} min={0.5} max={4} step={0.25} suffix="×" onChange={setScale} />
        <p className="field__hint">
          {Math.round(width * scale)} × {Math.round(height * scale)} px
        </p>
      </div>

      {format === 'png' && (
        <label className="check">
          <input type="checkbox" checked={transparent} onChange={(e) => setTransparent(e.target.checked)} />
          Transparent background
        </label>
      )}
      {format === 'jpg' && <Slider label="Quality" value={quality} min={40} max={100} onChange={setQuality} />}

      {pages.length > 1 && (
        <div className="field">
          <span className="field__label">Pages</span>
          <div className="segmented">
            <button type="button" className={which === 'all' ? 'is-active' : ''} onClick={() => setWhich('all')}>
              All pages ({pages.length})
            </button>
            <button type="button" className={which === 'current' ? 'is-active' : ''} onClick={() => setWhich('current')}>
              Current page
            </button>
          </div>
        </div>
      )}

      {error && <p className="form-error">{error}</p>}

      <button type="button" className="btn btn--primary btn--block" disabled={busy} onClick={run}>
        {busy ? <Loader2 size={18} className="spin" /> : <Download size={18} />}
        {busy ? 'Preparing…' : 'Download'}
      </button>
    </div>
  );
}
