import type { Estado, MarcaDia, Sesion } from './estado.ts';
import type { ModuloIndice, Pregunta, Respuesta } from './tipos.ts';
import { corregir } from './corregir.ts';
import { barajar, generador } from './azar.ts';
import { ganarVida, perderVida, VIDAS_MAX } from './vidas.ts';
import { marcar } from './repaso.ts';
import { diaDe } from './tiempo.ts';
import { APROBAR, GENERAL, hecha } from './progreso.ts';

export const PUNTOS = { acierto: 10, repaso: 5, sinFallos: 20, examen: 50 } as const;
export const POR_REPASO = 10;
/** Aciertos en un repaso que devuelven una vida. */
export const ACIERTOS_POR_VIDA = 5;
const DIAS_GUARDADOS = 400;

function anotarDia(e: Estado, ahora: number, cambio: Partial<MarcaDia>): Record<string, MarcaDia> {
  const hoy = diaDe(ahora);
  const d = e.dias[hoy] ?? { p: 0, a: 0, f: 0 };
  const dias: Record<string, MarcaDia> = { ...e.dias, [hoy]: { p: d.p + (cambio.p ?? 0), a: d.a + (cambio.a ?? 0), f: d.f + (cambio.f ?? 0) } };
  for (const k of Object.keys(dias)) if (Number(k) < hoy - DIAS_GUARDADOS) delete dias[k];
  return dias;
}

const sesionNueva = (tipo: Sesion['tipo'], id: string, cola: string[], semilla: number): Sesion => ({
  tipo,
  id,
  cola,
  pos: 0,
  total: cola.length,
  falladas: [],
  puntos: 0,
  respuestas: {},
  semilla,
});

export function empezarLeccion(e: Estado, id: string, preguntas: string[], semilla: number): Estado {
  return { ...e, sesion: sesionNueva('leccion', id, preguntas, semilla) };
}

export function empezarRepaso(e: Estado, preguntas: string[], semilla: number): Estado {
  return { ...e, sesion: sesionNueva('repaso', 'repaso', preguntas.slice(0, POR_REPASO), semilla) };
}

/** Diez preguntas del módulo, mitad de cada nivel; o veinte de todo el curso, dos por módulo. */
export function preguntasExamen(e: Estado, id: string, modulos: readonly ModuloIndice[], semilla: number): string[] {
  const azar = generador(semilla);
  const m = modulos.find((x) => x.id === id);
  if (m) return barajar(m.lecciones.flatMap((l) => barajar(l.preguntas, azar).slice(0, 5)), azar);
  return barajar(
    modulos.flatMap((x) => {
      const vistas = x.lecciones.filter((l, i) => i === 0 || hecha(e, l.id)).flatMap((l) => l.preguntas);
      return barajar(vistas, azar).slice(0, 2);
    }),
    azar,
  );
}

export function empezarExamen(e: Estado, id: string, modulos: readonly ModuloIndice[], semilla: number): Estado {
  return { ...e, sesion: sesionNueva('examen', id, preguntasExamen(e, id, modulos, semilla), semilla) };
}

export interface Efecto {
  bien: boolean;
  casi: boolean;
  puntos: number;
  perdioVida: boolean;
  ganoVida: boolean;
}

/**
 * Responde la pregunta que está al frente de la cola en una lección o un repaso.
 * Todo se aplica de una vez: si se cierra la página antes de seguir, no se repite ni se pierde nada.
 */
export function responder(e: Estado, p: Pregunta, r: Respuesta, ahora: number): { estado: Estado; efecto: Efecto } {
  const s = e.sesion;
  if (!s || s.tipo === 'examen' || s.cola[0] !== p.id) throw new Error('No hay una pregunta abierta con ese código');
  const { bien, casi = false } = corregir(p, r);
  const previa = e.preguntas[p.id];
  const yaFallada = s.falladas.includes(p.id);

  let puntos = 0;
  if (bien && s.tipo === 'leccion' && !previa?.a) puntos = PUNTOS.acierto;
  if (bien && s.tipo === 'repaso' && previa && previa.toca <= diaDe(ahora) && !yaFallada) puntos = PUNTOS.repaso;

  let vidas = e.vidas;
  let perdioVida = false;
  let ganoVida = false;
  if (e.ajustes.vidas && !bien && s.tipo === 'leccion') {
    vidas = perderVida(vidas, ahora);
    perdioVida = true;
  }
  const resto = s.cola.slice(1);
  const falladas = bien || yaFallada ? s.falladas : [...s.falladas, p.id];
  const cola = bien ? resto : [...resto, p.id];
  if (s.tipo === 'repaso' && bien) {
    const aciertos = s.total - cola.length;
    if (e.ajustes.vidas && aciertos === Math.min(ACIERTOS_POR_VIDA, s.total) && vidas.n < VIDAS_MAX) {
      vidas = ganarVida(vidas, ahora);
      ganoVida = true;
    }
  }
  return {
    estado: {
      ...e,
      puntos: e.puntos + puntos,
      vidas,
      // Al volver a verla en la misma sesión no cambia de caja: acertarla con la respuesta fresca no prueba nada.
      preguntas: { ...e.preguntas, [p.id]: yaFallada && bien ? { ...previa!, a: previa!.a + 1, u: ahora } : marcar(previa, bien, diaDe(ahora), ahora) },
      dias: anotarDia(e, ahora, { p: puntos, a: bien ? 1 : 0, f: bien ? 0 : 1 }),
      sesion: { ...s, cola, falladas, puntos: s.puntos + puntos },
    },
    efecto: { bien, casi, puntos, perdioVida, ganoVida },
  };
}

export interface ResumenPractica {
  tipo: 'leccion' | 'repaso';
  id: string;
  total: number;
  primera: number;
  pct: number;
  puntos: number;
  extra: number;
  /** Primera vez que termina esta lección. */
  estrena: boolean;
}

/** Cierra una lección o un repaso cuya cola ya quedó vacía. */
export function terminarPractica(e: Estado, ahora: number): { estado: Estado; resumen: ResumenPractica } {
  const s = e.sesion;
  if (!s || s.tipo === 'examen' || s.cola.length) throw new Error('La práctica no ha terminado');
  const primera = s.total - s.falladas.length;
  const pct = Math.round((primera / s.total) * 100);
  const antes = e.lecciones[s.id];
  const estrena = s.tipo === 'leccion' && !antes?.hecha;
  const extra = estrena && pct === 100 ? PUNTOS.sinFallos : 0;
  return {
    estado: {
      ...e,
      sesion: null,
      puntos: e.puntos + extra,
      dias: extra ? anotarDia(e, ahora, { p: extra }) : e.dias,
      lecciones:
        s.tipo === 'leccion'
          ? {
              ...e.lecciones,
              [s.id]: { leida: antes?.leida || ahora, hecha: antes?.hecha || ahora, mejor: Math.max(antes?.mejor ?? 0, pct) },
            }
          : e.lecciones,
    },
    resumen: { tipo: s.tipo, id: s.id, total: s.total, primera, pct, puntos: s.puntos + extra, extra, estrena },
  };
}

export function anotarExamen(e: Estado, id: string, r: Respuesta | undefined): Estado {
  if (e.sesion?.tipo !== 'examen') return e;
  const respuestas = { ...e.sesion.respuestas };
  if (r === undefined) delete respuestas[id];
  else respuestas[id] = r;
  return { ...e, sesion: { ...e.sesion, respuestas } };
}

export function irAPregunta(e: Estado, pos: number): Estado {
  if (e.sesion?.tipo !== 'examen') return e;
  return { ...e, sesion: { ...e.sesion, pos: Math.max(0, Math.min(e.sesion.cola.length - 1, pos)) } };
}

export interface ResumenExamen {
  id: string;
  pct: number;
  bien: number;
  total: number;
  aprobado: boolean;
  puntos: number;
  detalle: { id: string; bien: boolean; respuesta: Respuesta | undefined }[];
}

export function terminarExamen(e: Estado, preguntas: Pregunta[], ahora: number): { estado: Estado; resumen: ResumenExamen } {
  const s = e.sesion;
  if (s?.tipo !== 'examen') throw new Error('No hay un examen abierto');
  const detalle = preguntas.map((p) => ({ id: p.id, bien: corregir(p, s.respuestas[p.id]).bien, respuesta: s.respuestas[p.id] }));
  const bien = detalle.filter((d) => d.bien).length;
  const pct = Math.round((bien / detalle.length) * 100);
  const aprueba = pct >= APROBAR;
  const antes = e.examenes[s.id] ?? { mejor: 0, intentos: 0, ultimo: 0, aprobado: 0 };
  const puntos = aprueba && !antes.aprobado ? PUNTOS.examen * (s.id === GENERAL ? 2 : 1) : 0;
  const marcas = { ...e.preguntas };
  for (const d of detalle) marcas[d.id] = marcar(marcas[d.id], d.bien, diaDe(ahora), ahora);
  return {
    estado: {
      ...e,
      sesion: null,
      puntos: e.puntos + puntos,
      preguntas: marcas,
      dias: anotarDia(e, ahora, { p: puntos, a: bien, f: detalle.length - bien }),
      examenes: {
        ...e.examenes,
        [s.id]: {
          mejor: Math.max(antes.mejor, pct),
          intentos: antes.intentos + 1,
          ultimo: pct,
          aprobado: antes.aprobado || (aprueba ? ahora : 0),
        },
      },
    },
    resumen: { id: s.id, pct, bien, total: detalle.length, aprobado: aprueba, puntos, detalle },
  };
}

export function marcarLeida(e: Estado, id: string, ahora: number): Estado {
  const l = e.lecciones[id];
  return l?.leida ? e : { ...e, lecciones: { ...e.lecciones, [id]: { leida: ahora, hecha: l?.hecha ?? 0, mejor: l?.mejor ?? 0 } } };
}

export const abandonar = (e: Estado): Estado => ({ ...e, sesion: null });
