import { mode } from './mode.ts';

let use: (() => void) | null = null;
let listener: ((f: () => void) => void) | null = null;

/** Calls when a new version has been downloaded. It never changes by itself in the middle of a practice. */
export function onNewVersion(f: (use: () => void) => void): () => void {
  listener = f;
  if (use) f(use);
  return () => void (listener = null);
}

export function saveForOffline(): void {
  // In the apps the files are already on the phone, and in an LMS the LMS manages them.
  if (mode !== 'web' || !('serviceWorker' in navigator) || !import.meta.env.PROD) return;
  const hadOne = navigator.serviceWorker.controller !== null;
  void navigator.serviceWorker
    .register('./sw.js')
    .then((r) => {
      const ready = (w: ServiceWorker | null) => {
        if (!w || !hadOne) return;
        use = () => {
          navigator.serviceWorker.addEventListener('controllerchange', () => location.reload(), { once: true });
          w.postMessage('use');
        };
        listener?.(use);
      };
      ready(r.waiting);
      r.addEventListener('updatefound', () => {
        const w = r.installing;
        w?.addEventListener('statechange', () => w.state === 'installed' && ready(w));
      });
      // Whoever leaves the app open for days finds out too.
      document.addEventListener('visibilitychange', () => document.visibilityState === 'visible' && void r.update().catch(() => {}));
    })
    .catch(() => {
      /* Without a service worker everything works the same, but only online. */
    });
  void navigator.storage?.persist?.().catch(() => false);
}
