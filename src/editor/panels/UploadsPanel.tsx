import { useRef, useState } from 'react';
import { useShallow } from 'zustand/react/shallow';
import { isModelFile } from '../../lib/models';
import { CloudUpload, Loader2, Trash2 } from 'lucide-react';
import { createImage, createModel } from '../../lib/elements';
import type { Upload } from '../../lib/types';
import { deleteUpload, uploadImage, uploadModel, useAssets } from '../assets';
import { addElements, useEditor } from '../store';
import { IMAGE_DRAG_TYPE } from '../Workspace';

export function addUploadToPage(up: Pick<Upload, 'url' | 'width' | 'height'>) {
  const s = useEditor.getState();
  addElements([createImage(s, up.url, up.width ?? 512, up.height ?? 512)]);
}

export function UploadsPanel() {
  const uploads = useAssets(useShallow((s) => s.uploads.filter((u) => u.mime.startsWith('image/'))));
  const uploading = useAssets((s) => s.uploading);
  const input = useRef<HTMLInputElement>(null);
  const [error, setError] = useState('');
  const [dragging, setDragging] = useState(false);

  async function handle(files: FileList | File[]) {
    setError('');
    for (const file of files) {
      try {
        if (isModelFile(file)) {
          const up = await uploadModel(file);
          addElements([createModel(useEditor.getState(), up.url)]);
        } else {
          await uploadImage(file);
        }
      } catch (err) {
        setError((err as Error).message);
      }
    }
  }

  return (
    <div
      className={`panel${dragging ? ' is-dropping' : ''}`}
      onDragOver={(e) => {
        if (!e.dataTransfer.types.includes('Files')) return;
        e.preventDefault();
        setDragging(true);
      }}
      onDragLeave={() => setDragging(false)}
      onDrop={(e) => {
        e.preventDefault();
        setDragging(false);
        handle([...e.dataTransfer.files]);
      }}
    >
      <button type="button" className="btn btn--primary btn--block" onClick={() => input.current?.click()}>
        <CloudUpload size={18} /> Upload files
      </button>
      <input
        ref={input}
        type="file"
        accept="image/png,image/jpeg,image/webp,image/gif,image/svg+xml,image/avif,.glb,.gltf"
        multiple
        hidden
        onChange={(e) => {
          if (e.target.files) handle(e.target.files);
          e.target.value = '';
        }}
      />
      {error && <p className="form-error">{error}</p>}

      <div className="panel__scroll">
        {uploading > 0 && (
          <p className="upload-progress">
            <Loader2 size={16} className="spin" /> Uploading {uploading} {uploading === 1 ? 'file' : 'files'}…
          </p>
        )}
        {!uploads.length && !uploading && (
          <div className="empty-state">
            <p>Images you upload show up here.</p>
            <p className="muted">Drop files onto this panel or straight onto a page. You can paste images too.</p>
          </div>
        )}
        <div className="masonry">
          {uploads.map((up) => (
            <div key={up.id} className="masonry__item">
              <button
                type="button"
                className="upload-thumb"
                draggable
                onDragStart={(e) => e.dataTransfer.setData(IMAGE_DRAG_TYPE, JSON.stringify(up))}
                onClick={() => addUploadToPage(up)}
                title={up.name}
              >
                <img src={up.url} alt={up.name} loading="lazy" />
              </button>
              <button type="button" className="upload-thumb__delete" aria-label={`Delete ${up.name}`} onClick={() => deleteUpload(up.id)}>
                <Trash2 size={14} />
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
