import { useEffect, useRef, useState } from 'react';
import { useShallow } from 'zustand/react/shallow';
import { Loader2, Trash2, Upload as UploadIcon } from 'lucide-react';
import { createModel } from '../../lib/elements';
import { BUILTIN_MODELS, isModelMime } from '../../lib/models';
import { modelThumbnail } from '../canvas/model3d';
import { deleteUpload, uploadModel, useAssets } from '../assets';
import { addElements, useEditor } from '../store';
import { MODEL_DRAG_TYPE } from '../Workspace';

function add(src: string, color?: string) {
  addElements([createModel(useEditor.getState(), src, color)]);
}

export function ModelsPanel() {
  const models = useAssets(useShallow((s) => s.uploads.filter((u) => isModelMime(u.mime))));
  const uploading = useAssets((s) => s.uploading);
  const input = useRef<HTMLInputElement>(null);
  const [error, setError] = useState('');

  async function handle(files: FileList) {
    setError('');
    for (const file of files) {
      try {
        const up = await uploadModel(file);
        add(up.url);
      } catch (err) {
        setError((err as Error).message);
      }
    }
  }

  return (
    <div className="panel">
      <button type="button" className="btn btn--primary btn--block" onClick={() => input.current?.click()}>
        <UploadIcon size={17} /> Upload a 3D model
      </button>
      <input
        ref={input}
        type="file"
        accept=".glb,.gltf"
        multiple
        hidden
        onChange={(e) => {
          if (e.target.files) handle(e.target.files);
          e.target.value = '';
        }}
      />
      <p className="panel__hint">GLB works best. A .gltf file needs its textures embedded in the same file. Double-click a model on the page to turn it.</p>
      {error && <p className="form-error">{error}</p>}

      <div className="panel__scroll">
        {(models.length > 0 || uploading > 0) && (
          <section className="panel-section">
            <h3>Your models</h3>
            {uploading > 0 && (
              <p className="upload-progress">
                <Loader2 size={16} className="spin" /> Uploading…
              </p>
            )}
            <div className="model-grid">
              {models.map((m) => (
                <div key={m.id} className="model-tile-wrap">
                  <ModelTile src={m.url} label={m.name} />
                  <button type="button" className="upload-thumb__delete" aria-label={`Delete ${m.name}`} onClick={() => deleteUpload(m.id)}>
                    <Trash2 size={14} />
                  </button>
                </div>
              ))}
            </div>
          </section>
        )}

        <section className="panel-section">
          <h3>Shapes</h3>
          <div className="model-grid">
            {BUILTIN_MODELS.map((m) => (
              <ModelTile key={m.id} src={`builtin:${m.id}`} color={m.color} label={m.label} />
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}

function ModelTile({ src, color = '#cccccc', label }: { src: string; color?: string; label: string }) {
  const [url, setUrl] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let live = true;
    modelThumbnail({ src, color }).then(
      (u) => live && setUrl(u),
      () => live && setFailed(true),
    );
    return () => {
      live = false;
    };
  }, [src, color]);

  return (
    <button
      type="button"
      className="model-tile"
      title={label}
      draggable
      onDragStart={(e) => e.dataTransfer.setData(MODEL_DRAG_TYPE, JSON.stringify({ src, color }))}
      onClick={() => add(src, color)}
    >
      {url ? <img src={url} alt="" /> : failed ? <span className="muted small">Can’t preview</span> : <Loader2 size={18} className="spin muted" />}
    </button>
  );
}
