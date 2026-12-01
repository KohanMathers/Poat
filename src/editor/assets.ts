import { create } from 'zustand';
import { api } from '../lib/api';
import { setCustomFonts } from '../lib/fonts';
import type { BrandKit, CustomFont, Upload } from '../lib/types';

interface AssetState {
  uploads: Upload[];
  fonts: CustomFont[];
  brand: BrandKit;
  uploading: number;
  loaded: boolean;
}

export const useAssets = create<AssetState>(() => ({
  uploads: [],
  fonts: [],
  brand: { colors: [], heading: null, body: null, logos: [] },
  uploading: 0,
  loaded: false,
}));

const set = useAssets.setState;
const get = useAssets.getState;

export async function loadAssets() {
  if (get().loaded) return;
  const [uploads, fonts, brand] = await Promise.all([api.listUploads(), api.listFonts(), api.brand()]);
  setCustomFonts(fonts);
  set({ uploads, fonts, brand, loaded: true });
}

export function readImageSize(file: File): Promise<{ width: number; height: number }> {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      resolve({ width: img.naturalWidth || 512, height: img.naturalHeight || 512 });
      URL.revokeObjectURL(url);
    };
    img.onerror = () => {
      resolve({ width: 512, height: 512 });
      URL.revokeObjectURL(url);
    };
    img.src = url;
  });
}

export async function uploadImage(file: File): Promise<Upload> {
  set((s) => ({ uploading: s.uploading + 1 }));
  try {
    const size = await readImageSize(file);
    const upload = await api.upload(file, size);
    set((s) => ({ uploads: [upload, ...s.uploads] }));
    return upload;
  } finally {
    set((s) => ({ uploading: s.uploading - 1 }));
  }
}

export async function uploadModel(file: File): Promise<Upload> {
  set((s) => ({ uploading: s.uploading + 1 }));
  try {
    const upload = await api.upload(file);
    set((s) => ({ uploads: [upload, ...s.uploads] }));
    return upload;
  } finally {
    set((s) => ({ uploading: s.uploading - 1 }));
  }
}

export async function deleteUpload(id: string) {
  set((s) => ({ uploads: s.uploads.filter((u) => u.id !== id) }));
  await api.deleteUpload(id);
}

export async function uploadFont(file: File) {
  const family = file.name.replace(/\.(ttf|otf|woff2?)$/i, '').replace(/[-_]+/g, ' ').trim();
  const font = await api.uploadFont(file, family);
  const fonts = [...get().fonts, font];
  setCustomFonts(fonts);
  set({ fonts });
  return font;
}

export async function deleteFont(id: string) {
  const fonts = get().fonts.filter((f) => f.id !== id);
  setCustomFonts(fonts);
  set({ fonts });
  await api.deleteFont(id);
}

export async function saveBrand(patch: Partial<BrandKit>) {
  set((s) => ({ brand: { ...s.brand, ...patch } }));
  const brand = await api.saveBrand({ ...get().brand });
  set({ brand });
}
