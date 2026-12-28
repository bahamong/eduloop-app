import type { MarcaPregunta } from './repaso.ts';
import { VIDAS_MAX, type Vidas } from './vidas.ts';
import type { Respuesta } from './tipos.ts';

export const VERSION = 1;

export interface MarcaLeccion {
  leida: number;
  /** Momento en que terminó la práctica por primera vez. */
  hecha: number;
  /** Mejor porcentaje de aciertos a la primera. */
  mejor: number;
}
export interface MarcaExamen {
  mejor: number;
  intentos: number;
  ultimo: number;
  aprobado: number;
}
export interface MarcaDia {
  p: number;
  a: number;
  f: number;
}
export interface Sesion {
  tipo: 'leccion' | 'repaso' | 'examen';
  /** Lección, módulo, "general" o "repaso". */
  id: string;
  /** Preguntas por responder. En una lección, la fallada vuelve al final. */
  cola: string[];
  /** Solo en exámenes: pregunta a la vista. */
  pos: number;
  total: number;
  falladas: string[];
  puntos: number;
  respuestas: Record<string, Respuesta>;
  semilla: number;
}
export interface Ajustes {
  tema: 'auto' | 'claro' | 'oscuro';
  contraste: boolean;
  dislexia: boolean;
  /** Porcentaje: 90 a 150. */
  escala: number;
  vidas: boolean;
  /** Hora del aviso diario ("19:00") o vacío. Solo en las apps. */
  aviso: string;
}
export interface Estado {
  v: number;
  perfil: { nombre: string; foto: string };
  puntos: number;
  vidas: Vidas;
  lecciones: Record<string, MarcaLeccion>;
  preguntas: Record<string, MarcaPregunta>;
  examenes: Record<string, MarcaExamen>;
  dias: Record<string, MarcaDia>;
  sesion: Sesion | null;
  ajustes: Ajustes;
}

export function estadoNuevo(): Estado {
  return {
    v: VERSION,
    perfil: { nombre: '', foto: '' },
    puntos: 0,
    vidas: { n: VIDAS_MAX, desde: null },
    lecciones: {},
    preguntas: {},
    examenes: {},
    dias: {},
    sesion: null,
    ajustes: { tema: 'auto', contraste: false, dislexia: false, escala: 100, vidas: true, aviso: '' },
  };
}

// --- Leer datos guardados sin confiar en ellos ---

type Suelto = Record<string, unknown>;
const esObjeto = (x: unknown): x is Suelto => typeof x === 'object' && x !== null && !Array.isArray(x);
const obj = (x: unknown): Suelto => (esObjeto(x) ? x : {});
const num = (x: unknown, min = 0, max = Number.MAX_SAFE_INTEGER, si = min): number =>
  typeof x === 'number' && Number.isFinite(x) ? Math.min(max, Math.max(min, x)) : si;
const ent = (x: unknown, min = 0, max = Number.MAX_SAFE_INTEGER, si = min) => Math.round(num(x, min, max, si));
const txt = (x: unknown, max: number): string => (typeof x === 'string' ? x.slice(0, max) : '');
const lista = (x: unknown): string[] => (Array.isArray(x) ? x.filter((v): v is string => typeof v === 'string') : []);

function mapa<T>(x: unknown, clave: RegExp, leer: (v: Suelto) => T): Record<string, T> {
  const r: Record<string, T> = {};
  for (const [k, v] of Object.entries(obj(x))) if (clave.test(k) && esObjeto(v)) r[k] = leer(v);
  return r;
}
const CLAVE = /^[a-z0-9][a-z0-9.-]{0,59}$/;
const FOTO = /^data:image\/(webp|jpeg|png);base64,[A-Za-z0-9+/=]+$/;

function leerSesion(x: unknown): Sesion | null {
  if (!esObjeto(x)) return null;
  const cola = lista(x.cola);
  const tipo = x.tipo;
  if ((tipo !== 'leccion' && tipo !== 'repaso' && tipo !== 'examen') || !cola.length || typeof x.id !== 'string') return null;
  const respuestas: Record<string, Respuesta> = {};
  for (const [k, v] of Object.entries(obj(x.respuestas))) {
    if (typeof v === 'number' || typeof v === 'string') respuestas[k] = v;
    else if (Array.isArray(v) && v.every((n) => typeof n === 'number')) respuestas[k] = v as number[];
  }
  return {
    tipo,
    id: x.id,
    cola,
    pos: ent(x.pos, 0, cola.length - 1),
    total: ent(x.total, cola.length, 999, cola.length),
    falladas: lista(x.falladas),
    puntos: ent(x.puntos),
    respuestas,
    semilla: ent(x.semilla),
  };
}

/**
 * Convierte cualquier cosa en un estado válido: lo que no se entiende se reemplaza por su valor inicial
 * y lo demás se conserva. Devuelve null si no parece un progreso de EduLoop.
 */
export function sanear(x: unknown): Estado | null {
  if (!esObjeto(x) || typeof x.v !== 'number' || x.v > VERSION) return null;
  const n = estadoNuevo();
  const v = obj(x.vidas);
  const aj = obj(x.ajustes);
  const pf = obj(x.perfil);
  const vidas = ent(v.n, 0, VIDAS_MAX, VIDAS_MAX);
  const foto = txt(pf.foto, 200_000);
  return {
    v: VERSION,
    perfil: { nombre: txt(pf.nombre, 40), foto: FOTO.test(foto) ? foto : '' },
    puntos: ent(x.puntos),
    vidas: { n: vidas, desde: vidas === VIDAS_MAX || typeof v.desde !== 'number' ? null : num(v.desde) },
    lecciones: mapa(x.lecciones, CLAVE, (m) => ({ leida: num(m.leida), hecha: num(m.hecha), mejor: ent(m.mejor, 0, 100) })),
    preguntas: mapa(x.preguntas, CLAVE, (m) => ({
      a: ent(m.a),
      f: ent(m.f),
      caja: ent(m.caja, 0, 5),
      toca: ent(m.toca),
      u: num(m.u),
    })),
    examenes: mapa(x.examenes, CLAVE, (m) => ({
      mejor: ent(m.mejor, 0, 100),
      intentos: ent(m.intentos),
      ultimo: ent(m.ultimo, 0, 100),
      aprobado: num(m.aprobado),
    })),
    dias: mapa(x.dias, /^\d{1,6}$/, (m) => ({ p: ent(m.p), a: ent(m.a), f: ent(m.f) })),
    sesion: leerSesion(x.sesion),
    ajustes: {
      tema: aj.tema === 'claro' || aj.tema === 'oscuro' ? aj.tema : 'auto',
      contraste: aj.contraste === true,
      dislexia: aj.dislexia === true,
      escala: Math.round(num(aj.escala, 90, 150, 100) / 10) * 10,
      vidas: aj.vidas !== false,
      aviso: typeof aj.aviso === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(aj.aviso) ? aj.aviso : n.ajustes.aviso,
    },
  };
}

// --- Unir dos progresos (otra pestaña o un archivo) sin perder nada ---

function unir<T>(a: Record<string, T>, b: Record<string, T>, elegir: (x: T, y: T) => T): Record<string, T> {
  const r = { ...a };
  for (const [k, v] of Object.entries(b)) r[k] = k in r ? elegir(r[k]!, v) : v;
  return r;
}
/** La fecha más antigua que no sea cero. */
const primera = (a: number, b: number) => (a && b ? Math.min(a, b) : a || b);

export function combinar(propio: Estado, otro: Estado): Estado {
  return {
    ...propio,
    perfil: { nombre: propio.perfil.nombre || otro.perfil.nombre, foto: propio.perfil.foto || otro.perfil.foto },
    puntos: Math.max(propio.puntos, otro.puntos),
    lecciones: unir(propio.lecciones, otro.lecciones, (x, y) => ({
      leida: primera(x.leida, y.leida),
      hecha: primera(x.hecha, y.hecha),
      mejor: Math.max(x.mejor, y.mejor),
    })),
    preguntas: unir(propio.preguntas, otro.preguntas, (x, y) => (y.u > x.u ? y : x)),
    examenes: unir(propio.examenes, otro.examenes, (x, y) => ({
      mejor: Math.max(x.mejor, y.mejor),
      intentos: Math.max(x.intentos, y.intentos),
      ultimo: y.intentos > x.intentos ? y.ultimo : x.ultimo,
      aprobado: primera(x.aprobado, y.aprobado),
    })),
    dias: unir(propio.dias, otro.dias, (x, y) => (y.a + y.f > x.a + x.f ? y : x)),
  };
}
