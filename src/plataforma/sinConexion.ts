import { modo } from './modo.ts';

let usar: (() => void) | null = null;
let oyente: ((f: () => void) => void) | null = null;

/** Avisa cuando ya se bajó una versión nueva. Nunca se cambia sola a mitad de una práctica. */
export function alHaberVersion(f: (usar: () => void) => void): () => void {
  oyente = f;
  if (usar) f(usar);
  return () => void (oyente = null);
}

export function guardarSinConexion(): void {
  // En las apps los archivos ya están en el teléfono, y en el aula los administra el aula.
  if (modo !== 'web' || !('serviceWorker' in navigator) || !import.meta.env.PROD) return;
  const habia = navigator.serviceWorker.controller !== null;
  void navigator.serviceWorker
    .register('./sw.js')
    .then((r) => {
      const lista = (w: ServiceWorker | null) => {
        if (!w || !habia) return;
        usar = () => {
          navigator.serviceWorker.addEventListener('controllerchange', () => location.reload(), { once: true });
          w.postMessage('usar');
        };
        oyente?.(usar);
      };
      lista(r.waiting);
      r.addEventListener('updatefound', () => {
        const w = r.installing;
        w?.addEventListener('statechange', () => w.state === 'installed' && lista(w));
      });
      // Quien deja la app abierta por días también se entera.
      document.addEventListener('visibilitychange', () => document.visibilityState === 'visible' && void r.update().catch(() => {}));
    })
    .catch(() => {
      /* Sin service worker todo funciona igual, pero solo con conexión. */
    });
  void navigator.storage?.persist?.().catch(() => false);
}
