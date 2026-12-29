import type { Settings } from '../core/state.ts';
import regular from '../fonts/opendyslexic-latin-400-normal.woff2';
import bold from '../fonts/opendyslexic-latin-700-normal.woff2';

const COLOR = { light: '#bfe4f6', dark: '#0d1b2e' };
let fontRequested = false;

/** Applies theme, contrast, font and size to the document. The script in index.html does the same before painting. */
export function dress(s: Settings): void {
  const root = document.documentElement;
  const theme = s.theme === 'dark' || (s.theme === 'auto' && matchMedia('(prefers-color-scheme: dark)').matches) ? 'dark' : 'light';
  root.dataset.theme = theme;
  root.toggleAttribute('data-contrast', s.contrast);
  root.toggleAttribute('data-dyslexia', s.dyslexia);
  root.style.fontSize = s.scale === 100 ? '' : `${s.scale}%`;
  document.querySelector('meta[name=theme-color]')?.setAttribute('content', COLOR[theme]);
  if (s.dyslexia && !fontRequested) {
    // It is only downloaded if someone uses it.
    fontRequested = true;
    for (const [url, weight] of [[regular, '400'], [bold, '700']] as const) {
      const f = new FontFace('OpenDyslexic', `url(${url})`, { weight, display: 'swap' });
      document.fonts.add(f);
      void f.load().catch(() => (fontRequested = false));
    }
  }
}
export const followSystem = (f: () => void) => matchMedia('(prefers-color-scheme: dark)').addEventListener('change', f);
