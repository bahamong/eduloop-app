import { useEffect, useState } from 'preact/hooks';

export const VISTAS = ['m', 'leer', 'practicar', 'examen', 'repaso', 'glosario', 'progreso', 'ajustes', 'cuenta', 'iphone', 'acerca'] as const;
export type Vista = (typeof VISTAS)[number] | 'inicio' | 'nada';
export interface Ruta {
  vista: Vista;
  id: string;
}

export function leerRuta(hash: string): Ruta {
  const [vista = '', id = ''] = hash.replace(/^#?\/?/, '').split('/');
  if (!vista) return { vista: 'inicio', id: '' };
  const v = VISTAS.find((x) => x === vista);
  let limpio = '';
  try {
    limpio = decodeURIComponent(id);
  } catch {
    /* Dirección mal escrita. */
  }
  return v ? { vista: v, id: limpio } : { vista: 'nada', id: '' };
}

const alturas = new Map<string, number>();
let anterior = location.hash;
let haciaAtras = false;

export function ir(destino: string, reemplazar = false): void {
  if (reemplazar) location.replace(destino);
  else location.hash = destino.replace(/^#/, '');
}

export function usarRuta(): Ruta {
  const [hash, poner] = useState(location.hash);
  useEffect(() => {
    history.scrollRestoration = 'manual';
    let conEnlace = false;
    const clic = (ev: MouseEvent) => {
      conEnlace = (ev.target as Element | null)?.closest?.('a[href^="#"]') !== null;
    };
    const cambio = () => {
      alturas.set(anterior, scrollY);
      anterior = location.hash;
      haciaAtras = !conEnlace && alturas.has(anterior);
      conEnlace = false;
      poner(location.hash);
    };
    addEventListener('click', clic, true);
    addEventListener('hashchange', cambio);
    // Por si la dirección cambió entre pintar y empezar a escuchar.
    poner(location.hash);
    return () => {
      removeEventListener('click', clic, true);
      removeEventListener('hashchange', cambio);
    };
  }, []);
  return leerRuta(hash);
}

/** Tras cambiar de pantalla: arriba y con el foco en el título, o donde estaba si volvió atrás. */
export function alLlegar(): void {
  scrollTo(0, haciaAtras ? (alturas.get(location.hash) ?? 0) : 0);
  if (!haciaAtras) document.querySelector<HTMLElement>('main h1')?.focus({ preventScroll: true });
}
