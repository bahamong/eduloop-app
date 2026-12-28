import { useEffect, useState } from 'preact/hooks';
import todos from 'virtual:indice';
import cargadores from 'virtual:modulos';
import type { LeccionCompleta, LeccionIndice, ModuloCompleto, ModuloIndice, Pregunta } from '../nucleo/tipos.ts';
import { moduloAula } from '../plataforma/modo.ts';

/** En el aula virtual cada paquete muestra un solo módulo. */
export const indice: ModuloIndice[] = moduloAula ? todos.filter((m) => m.id === moduloAula) : todos;

export const buscarModulo = (id: string): ModuloIndice | undefined => indice.find((m) => m.id === id);
export function buscarLeccion(id: string): { modulo: ModuloIndice; leccion: LeccionIndice } | undefined {
  for (const modulo of indice) {
    const leccion = modulo.lecciones.find((l) => l.id === id);
    if (leccion) return { modulo, leccion };
  }
  return undefined;
}
export const moduloDePregunta = (id: string): string => id.slice(0, id.lastIndexOf('.')).replace(/-[ab]$/, '');

const listos = new Map<string, ModuloCompleto>();
export async function cargarModulos(ids: string[]): Promise<ModuloCompleto[]> {
  return Promise.all(
    [...new Set(ids)].map(async (id) => {
      const ya = listos.get(id);
      if (ya) return ya;
      const { default: m } = await cargadores[id]!();
      listos.set(id, m);
      return m;
    }),
  );
}
export function preguntaLista(id: string): Pregunta | undefined {
  return listos.get(moduloDePregunta(id))?.lecciones.flatMap((l) => l.preguntas).find((p) => p.id === id);
}
export const leccionLista = (modulo: string, id: string): LeccionCompleta | undefined =>
  listos.get(modulo)?.lecciones.find((l) => l.id === id);

export type Carga = { estado: 'cargando' } | { estado: 'listo' } | { estado: 'error' };

/** Baja los módulos que hagan falta. Si ya están, responde de una vez sin parpadeo. */
export function usarModulos(ids: string[]): Carga {
  const clave = [...new Set(ids)].join();
  const yaEsta = clave.split(',').every((id) => !id || listos.has(id));
  const [fallo, ponerFallo] = useState('');
  const [, otro] = useState(0);
  useEffect(() => {
    if (yaEsta) return;
    let vivo = true;
    cargarModulos(clave.split(',')).then(
      () => vivo && (ponerFallo(''), otro((n) => n + 1)),
      () => vivo && ponerFallo(clave),
    );
    return () => void (vivo = false);
  }, [clave]);
  if (yaEsta) return { estado: 'listo' };
  return { estado: fallo === clave ? 'error' : 'cargando' };
}

/**
 * Vuelve a cargar la página si ya hay red. No basta con pedir otra vez el módulo:
 * hay navegadores que recuerdan el fallo de un import() y no lo repiten.
 */
export async function reintentar(): Promise<boolean> {
  const hay = await fetch(location.pathname, { method: 'HEAD', cache: 'no-store' }).then((r) => r.ok, () => false);
  if (hay) location.reload();
  return hay;
}
