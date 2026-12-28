/** Mantiene este equipo al día con la cuenta. Se baja solo si hay cuenta o si se abre su pantalla. */
import { useEffect, useState } from 'preact/hooks';
import { alCambiar, cambiar, empezarDeCero, ver } from '../estado/almacen.ts';
import { explicar } from '../nucleo/aviso.ts';
import type { Nube } from '../nucleo/estado.ts';
import { porSubir, ronda } from './ronda.ts';
import * as servicio from './servicio.ts';

const ESPERA_CAMBIO = 3000;
const CADA = 60_000;
const ESPERA_MAX = 15 * 60_000;

export interface Situacion {
  fase: 'quieta' | 'trabajando' | 'al-dia' | 'sin-red' | 'fallo';
  mensaje: string;
}
let situacion: Situacion = { fase: 'quieta', mensaje: '' };
let ultima = 0;
const oyentes = new Set<() => void>();
function decir(fase: Situacion['fase'], mensaje = ''): void {
  situacion = { fase, mensaje };
  if (fase === 'al-dia') ultima = Date.now();
  oyentes.forEach((f) => f());
}
export function usarNube(): Situacion & { ultima: number } {
  const [, tocar] = useState(0);
  useEffect(() => {
    const f = () => tocar((n) => n + 1);
    oyentes.add(f);
    return () => void oyentes.delete(f);
  }, []);
  return { ...situacion, ultima };
}

const guardar = (c: Partial<Nube>) => cambiar((e) => (e.nube ? { ...e, nube: { ...e.nube, ...c } } : e));
// Con varias pestañas abiertas, de a una.
const enTurno = (f: () => Promise<void>): Promise<void> => (navigator.locks ? navigator.locks.request('eduloop-nube', f) : f());

async function vuelta(): Promise<void> {
  const nube = ver().nube;
  if (!nube) return;
  const cuenta = servicio.abrir({ uid: nube.uid, renovar: nube.renovar }, (renovar) => guardar({ renovar }));
  await ronda({ ver, cambiar, ahora: Date.now, ...cuenta });
}

let enCurso: Promise<void> | null = null;
let reloj: ReturnType<typeof setTimeout> | undefined;
let espera = CADA;
/** Mientras se borra la cuenta, para no volver a llenarla. */
let pausa = false;

/** Una sincronización completa. Nunca falla: el resultado queda en la situación. */
export function sincronizar(): Promise<void> {
  enCurso ??= (async () => {
    clearTimeout(reloj);
    decir('trabajando');
    try {
      await enTurno(vuelta);
      espera = CADA;
      decir('al-dia');
    } catch (e) {
      espera = Math.min(espera * 2, ESPERA_MAX);
      if (e instanceof servicio.SesionVencida) {
        guardar({ renovar: '' });
        decir('quieta');
      } else if (e instanceof servicio.SinRed) decir('sin-red');
      else decir('fallo', explicar(e));
    } finally {
      enCurso = null;
      // Si algo cambió mientras se enviaba, no espera al siguiente minuto.
      programar(situacion.fase === 'al-dia' && porSubir(ver(), Date.now()) ? ESPERA_CAMBIO : espera);
    }
  })();
  return enCurso;
}
const puede = () => !pausa && Boolean(ver().nube?.renovar) && document.visibilityState === 'visible';
function programar(ms: number): void {
  clearTimeout(reloj);
  reloj = setTimeout(() => (puede() ? void sincronizar() : programar(CADA)), ms);
}

let conectada = false;
export function conectar(): void {
  if (conectada) return;
  conectada = true;
  let antes = ver();
  alCambiar(() => {
    const e = ver();
    // Solo importa el avance: los ajustes y la práctica a medias son de este equipo.
    const cambio = e.preguntas !== antes.preguntas || e.lecciones !== antes.lecciones || e.examenes !== antes.examenes || e.perfil !== antes.perfil || e.cero !== antes.cero || e.puntos !== antes.puntos;
    antes = e;
    if (cambio && !enCurso && e.nube?.renovar && situacion.fase !== 'fallo') programar(ESPERA_CAMBIO);
  });
  addEventListener('online', () => puede() && void sincronizar());
  document.addEventListener('visibilitychange', () => {
    // Al volver se trae lo de otros equipos; al irse se sube lo que falte.
    if (!pausa && ver().nube?.renovar && (document.visibilityState === 'visible' || porSubir(ver(), Date.now()))) void sincronizar();
  });
  if (puede()) void sincronizar();
}

const alAzar = () => Array.from(crypto.getRandomValues(new Uint8Array(9)), (b) => b.toString(36).padStart(2, '0')).join('');

export async function entrar(correo: string, clave: string, nueva: boolean): Promise<void> {
  const quien = await (nueva ? servicio.crearCuenta : servicio.entrar)(correo, clave);
  cambiar((e) => ({
    ...e,
    // Si es la misma cuenta que se había desconectado, sigue donde iba.
    nube: e.nube?.uid === quien.uid ? { ...e.nube, ...quien } : { ...quien, equipo: alAzar(), n: 0, visto: 0, base: null, pendiente: null, cuando: 0 },
  }));
  conectar();
  await enCurso;
  await sincronizar();
}
export const enviarEnlace = servicio.enviarEnlace;

/** Desconecta este equipo. El avance puede quitarse de aquí o quedarse. */
export function salir(quitar: boolean): void {
  if (quitar) empezarDeCero(false);
  else cambiar((e) => ({ ...e, nube: null }));
  decir('quieta');
}

/** Borra la cuenta y todo lo que guardaba. Lo de este equipo se queda. */
export async function borrarCuenta(clave: string): Promise<void> {
  const { correo } = ver().nube!;
  const quien = await servicio.entrar(correo, clave);
  pausa = true;
  try {
    await enCurso;
    await servicio.abrir(quien, () => {}).borrar();
    salir(false);
  } finally {
    pausa = false;
  }
}
