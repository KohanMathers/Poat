import { useEffect, useState } from 'react';

const cache = new Map<string, HTMLImageElement>();
const pending = new Map<string, Promise<HTMLImageElement>>();

export function loadImage(src: string): Promise<HTMLImageElement> {
  const hit = cache.get(src);
  if (hit) return Promise.resolve(hit);
  let p = pending.get(src);
  if (!p) {
    p = new Promise((resolve, reject) => {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => {
        cache.set(src, img);
        pending.delete(src);
        resolve(img);
      };
      img.onerror = () => {
        pending.delete(src);
        reject(new Error(`Could not load ${src}`));
      };
      img.src = src;
    });
    pending.set(src, p);
  }
  return p;
}

export function useImage(src: string) {
  const [image, setImage] = useState(() => cache.get(src) ?? null);
  useEffect(() => {
    let live = true;
    loadImage(src).then(
      (img) => live && setImage(img),
      () => live && setImage(null),
    );
    return () => {
      live = false;
    };
  }, [src]);
  return image;
}
