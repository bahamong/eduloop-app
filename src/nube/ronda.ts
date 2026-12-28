import { leerProgreso, progresoDe, VERSION, type Estado, type Nube, type Progreso } from '../nucleo/estado.ts';
import { fusionar, huella } from '../nucleo/fusion.ts';
import { Aviso } from '../nucleo/aviso.ts';

/** Lo que una ronda necesita de afuera. En las pruebas se cambia por un servidor de mentira. */
export interface Puertos {
  ver(): Estado;
  cambiar(f: (e: Estado) => Estado): unknown;
  /** Lo guardado en la cuenta, o null si no hay nada. */
  leer(): Promise<{ texto: string; version: string } | null>;
  /** Guarda solo si nadie escribió después de `version`. Devuelve si quedó guardado. */
  escribir(texto: string, version: string | null): Promise<boolean>;
  /** Falla si la cuenta ya no existe. */
  comprobar(): Promise<void>;
  ahora(): number;
}

function entender(texto: string): { progreso: Progreso; equipos: Record<string, number> } {
  let x: { v?: unknown; equipos?: unknown } = {};
  try {
    x = JSON.parse(texto) as typeof x;
  } catch {
    /* Se avisa abajo. */
  }
  const progreso = leerProgreso(x);
  // Nunca se escribe encima de algo que no se entiende.
  if (!progreso) throw new Aviso(typeof x.v === 'number' && x.v > VERSION ? 'Tu cuenta tiene datos de una versión más nueva de EduLoop. Actualiza la aplicación en este equipo.' : 'No se entiende lo que hay guardado en tu cuenta. Tu avance sigue en este equipo.');
  const equipos: Record<string, number> = {};
  for (const [k, n] of Object.entries((x.equipos ?? {}) as object)) if (typeof n === 'number') equipos[k] = n;
  return { progreso, equipos };
}

/** Hay algo en este equipo que la cuenta todavía no tiene. */
export const porSubir = (e: Estado, ahora: number): boolean => e.nube !== null && (!e.nube.base || huella(e, ahora) !== huella(e.nube.base, ahora));

/**
 * Primero trae lo de la cuenta y lo une con lo de este equipo; después sube el resultado si algo cambió.
 * Cada paso queda guardado antes de seguir, así que se puede cortar en cualquier punto.
 */
export async function ronda(p: Puertos): Promise<void> {
  for (let intento = 0; intento < 6; intento++) {
    const doc = await p.leer();
    const e = p.ver();
    const nube = e.nube;
    if (!nube) return;
    if (!doc && nube.base) await p.comprobar();
    const cuenta = doc && entender(doc.texto);
    const llego = cuenta?.equipos[nube.equipo] ?? 0;
    const anotar = (cambio: Partial<Nube>, progreso?: Progreso) =>
      p.cambiar((x) => (x.nube?.uid === nube.uid ? { ...x, ...progreso, sesion: progreso && nube.base && progreso.cero !== x.cero ? null : x.sesion, nube: { ...x.nube, ...cambio } } : x));

    let unido = progresoDe(e);
    if (cuenta) {
      const alla = cuenta.progreso;
      // ¿Qué es lo último que ambos tenían igual? Si la cuenta recuerda un envío que este equipo no, no se sabe.
      const base = nube.pendiente && llego === nube.n ? nube.pendiente : llego === nube.visto ? nube.base : 'perdida';
      if (!base) unido.cero = alla.cero;
      unido = fusionar(unido, alla, base, p.ahora());
      const igual = huella(unido, p.ahora()) === huella(alla, p.ahora());
      const nada = igual && !nube.pendiente && nube.base && nube.visto === llego && huella(nube.base, p.ahora()) === huella(alla, p.ahora()) && huella(e, p.ahora()) === huella(unido, p.ahora());
      // Si nada cambió no se vuelve a escribir en el disco.
      if (!nada) anotar({ base: alla, visto: llego, pendiente: null, cuando: p.ahora() }, unido);
      if (igual) return;
    }
    const n = Math.max(nube.n, llego) + 1;
    // Se anota antes de enviar: si se corta la conexión y sí llegó, la próxima ronda lo reconoce.
    anotar({ n, pendiente: unido });
    if (await p.escribir(JSON.stringify({ ...unido, equipos: { ...cuenta?.equipos, [nube.equipo]: n } }), doc?.version ?? null)) {
      return void anotar({ base: unido, visto: n, pendiente: null, cuando: p.ahora() });
    }
  }
  throw new Aviso('Otro equipo está guardando al mismo tiempo. En un momento se intenta otra vez.');
}
