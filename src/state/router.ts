import { useEffect, useState } from 'preact/hooks';
import { fromSavedId } from '../core/saved.ts';

export const VIEWS = ['m', 'read', 'practice', 'exam', 'review', 'glossary', 'progress', 'settings', 'account', 'iphone', 'about'] as const;
export type View = (typeof VIEWS)[number] | 'home' | 'nothing';
export interface Route {
  view: View;
  id: string;
}

/** The addresses were in Spanish before version 2.2. People have them in bookmarks, shared links and shortcuts. */
const OLD_VIEWS: Record<string, View> = {
  leer: 'read',
  practicar: 'practice',
  examen: 'exam',
  repaso: 'review',
  glosario: 'glossary',
  progreso: 'progress',
  ajustes: 'settings',
  cuenta: 'account',
  acerca: 'about',
};

export function readRoute(hash: string): Route {
  const [first = '', id = ''] = hash.replace(/^#?\/?/, '').split('/');
  if (!first) return { view: 'home', id: '' };
  const view = VIEWS.find((x) => x === first) ?? (Object.hasOwn(OLD_VIEWS, first) ? OLD_VIEWS[first] : undefined);
  let clean = '';
  try {
    clean = fromSavedId(decodeURIComponent(id));
  } catch {
    /* A badly written address. */
  }
  return view ? { view, id: clean } : { view: 'nothing', id: '' };
}

const heights = new Map<string, number>();
let previous = location.hash;
let goingBack = false;

export function useRoute(): Route {
  const [hash, setHash] = useState(location.hash);
  useEffect(() => {
    history.scrollRestoration = 'manual';
    let byLink = false;
    const click = (ev: MouseEvent) => {
      byLink = (ev.target as Element | null)?.closest?.('a[href^="#"]') !== null;
    };
    const change = () => {
      heights.set(previous, scrollY);
      previous = location.hash;
      goingBack = !byLink && heights.has(previous);
      byLink = false;
      setHash(location.hash);
    };
    addEventListener('click', click, true);
    addEventListener('hashchange', change);
    // In case the address changed between painting and starting to listen.
    setHash(location.hash);
    return () => {
      removeEventListener('click', click, true);
      removeEventListener('hashchange', change);
    };
  }, []);
  return readRoute(hash);
}

/** After changing screens: at the top and with the focus on the title, or where they were if they went back. */
export function arrive(): void {
  scrollTo(0, goingBack ? (heights.get(location.hash) ?? 0) : 0);
  if (!goingBack) document.querySelector<HTMLElement>('main h1')?.focus({ preventScroll: true });
}
