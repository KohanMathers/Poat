export const BUILTIN_MODELS: { id: string; label: string; color: string }[] = [
  { id: 'knot', label: 'Knot', color: '#ff5f1f' },
  { id: 'sphere', label: 'Sphere', color: '#2f6bff' },
  { id: 'cube', label: 'Cube', color: '#d4f25a' },
  { id: 'donut', label: 'Donut', color: '#f472b6' },
  { id: 'heart', label: 'Heart', color: '#ef4444' },
  { id: 'capsule', label: 'Capsule', color: '#a78bfa' },
  { id: 'cone', label: 'Cone', color: '#fbbf24' },
  { id: 'cylinder', label: 'Cylinder', color: '#14b8a6' },
  { id: 'gem', label: 'Gem', color: '#38bdf8' },
  { id: 'dodeca', label: 'Dodecahedron', color: '#22c55e' },
  { id: 'ring', label: 'Ring', color: '#f59e0b' },
  { id: 'star', label: 'Star', color: '#facc15' },
];

export const MODEL_EXTENSIONS = ['.glb', '.gltf'];

export function isModelFile(file: File) {
  const name = file.name.toLowerCase();
  return MODEL_EXTENSIONS.some((ext) => name.endsWith(ext));
}

export function isModelMime(mime: string) {
  return mime.startsWith('model/');
}
