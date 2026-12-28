import type { Ajustes } from '../nucleo/estado.ts';
import normal from '../letra/opendyslexic-latin-400-normal.woff2';
import negrita from '../letra/opendyslexic-latin-700-normal.woff2';

const COLOR = { claro: '#bfe4f6', oscuro: '#0d1b2e' };
let letraPedida = false;

/** Aplica tema, contraste, letra y tamaño al documento. El guion de index.html hace lo mismo antes de pintar. */
export function vestir(a: Ajustes): void {
  const r = document.documentElement;
  const oscuro = a.tema === 'oscuro' || (a.tema === 'auto' && matchMedia('(prefers-color-scheme: dark)').matches);
  r.dataset.tema = oscuro ? 'oscuro' : 'claro';
  r.toggleAttribute('data-contraste', a.contraste);
  r.toggleAttribute('data-dislexia', a.dislexia);
  r.style.fontSize = a.escala === 100 ? '' : `${a.escala}%`;
  document.querySelector('meta[name=theme-color]')?.setAttribute('content', oscuro ? COLOR.oscuro : COLOR.claro);
  if (a.dislexia && !letraPedida) {
    // Solo se baja si alguien la usa.
    letraPedida = true;
    for (const [url, weight] of [[normal, '400'], [negrita, '700']] as const) {
      const f = new FontFace('OpenDyslexic', `url(${url})`, { weight, display: 'swap' });
      document.fonts.add(f);
      void f.load().catch(() => (letraPedida = false));
    }
  }
}
export const seguirSistema = (f: () => void) => matchMedia('(prefers-color-scheme: dark)').addEventListener('change', f);
