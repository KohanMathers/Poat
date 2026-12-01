import { useSyncExternalStore } from 'react';
import type { CustomFont } from './types';

export const SYSTEM_FONTS = ['Arial', 'Georgia', 'Times New Roman', 'Courier New', 'Verdana'];

export const WEB_FONTS = [
  'Inter',
  'Roboto',
  'Open Sans',
  'Lato',
  'Montserrat',
  'Poppins',
  'Raleway',
  'Nunito',
  'Work Sans',
  'DM Sans',
  'Manrope',
  'Space Grotesk',
  'Archivo',
  'Archivo Black',
  'Oswald',
  'Bebas Neue',
  'Anton',
  'League Spartan',
  'Syne',
  'Playfair Display',
  'Merriweather',
  'Lora',
  'Libre Baskerville',
  'Cormorant Garamond',
  'DM Serif Display',
  'Fraunces',
  'Abril Fatface',
  'Space Mono',
  'JetBrains Mono',
  'Pacifico',
  'Caveat',
  'Dancing Script',
  'Permanent Marker',
  'Shrikhand',
  'Righteous',
];

let customFonts: CustomFont[] = [];
const loaded = new Map<string, Promise<void>>();

let version = 0;
const listeners = new Set<() => void>();
function bump() {
  version++;
  listeners.forEach((fn) => fn());
}

export function useFontsVersion() {
  return useSyncExternalStore(
    (fn) => {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },
    () => version,
  );
}

export function setCustomFonts(fonts: CustomFont[]) {
  customFonts = fonts;
  fonts.forEach((f) => loadFont(f.family));
  bump();
}

export function getCustomFonts() {
  return customFonts;
}

export function loadFont(family: string): Promise<void> {
  const existing = loaded.get(family);
  if (existing) return existing;

  let promise: Promise<void>;
  const custom = customFonts.find((f) => f.family === family);

  if (custom) {
    const face = new FontFace(family, `url(${custom.url})`);
    promise = face.load().then((f) => {
      document.fonts.add(f);
    });
  } else if (WEB_FONTS.includes(family)) {
    promise = webFontStylesheet(family).then(() =>
      Promise.all([
        document.fonts.load(`400 16px "${family}"`),
        document.fonts.load(`700 16px "${family}"`),
        document.fonts.load(`italic 400 16px "${family}"`),
      ]).then(() => undefined),
    );
  } else {
    promise = Promise.resolve();
  }

  const settled = promise.catch(() => undefined).then(bump);
  loaded.set(family, settled);
  return settled;
}

const stylesheets = new Map<string, Promise<void>>();

export function webFontStylesheet(family: string): Promise<void> {
  let p = stylesheets.get(family);
  if (!p) {
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = `https://fonts.googleapis.com/css2?family=${encodeURIComponent(family)}:ital,wght@0,400;0,700;1,400;1,700&display=swap`;
    p = new Promise<void>((resolve) => {
      link.onload = () => resolve();
      link.onerror = () => resolve();
    });
    document.head.appendChild(link);
    stylesheets.set(family, p);
  }
  return p;
}

export function loadFonts(families: Iterable<string>) {
  return Promise.all([...new Set(families)].map(loadFont));
}
