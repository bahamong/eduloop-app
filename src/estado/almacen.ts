import { useEffect, useState } from 'preact/hooks';
import { combinar, estadoNuevo, progresoDe, sanear, type Estado } from '../nucleo/estado.ts';
import { vidasAlDia } from '../nucleo/vidas.ts';
import { modo, nativo } from '../plataforma/modo.ts';
import { Aviso } from '../nucleo/aviso.ts';

const CLAVE = 'eduloop';
const RESPALDO = 'eduloop-respaldo';
const DANADO = 'eduloop-danado';

/** Dónde se guarda. En el aula virtual es el propio aula; en lo demás, el navegador. */
export interface Medio {
  leer(clave: string): string | null;
  escribir(clave: string, valor: string): void;
}
const navegador: Medio = {
  leer: (k) => localStorage.getItem(k),
  escribir: (k, v) => localStorage.setItem(k, v),
};

let medio: Medio = navegador;
let actual: Estado = estadoNuevo();
/** Problema de guardado que la persona debe conocer. */
let problema: '' | 'sin-guardar' | 'recuperado' | 'danado' = '';
/** Copia extra en las apps, por si el sistema borra los datos del navegador interno. */
let espejo: ((t: string) => void) | null = null;
/** Al abrir no había nada que se pudiera leer: si hay copia en el teléfono, manda la copia. */
let vacio = false;
/** Cuenta cada guardado en las apps, para saber cuál es más nuevo: el del navegador interno o la copia. */
let serie = 0;
let alAbrir: Estado = actual;
const oyentes = new Set<() => void>();
let vuelta = 0;
const avisar = () => {
  vuelta++;
  oyentes.forEach((f) => f());
};

function interpretar(t: string | null): Estado | null {
  if (!t) return null;
  try {
    return sanear(JSON.parse(t));
  } catch {
    return null;
  }
}

function serieDe(t: string | null): number {
  try {
    return Number(JSON.parse(t ?? '{}').serie) || 0;
  } catch {
    return 0;
  }
}

function guardar(): void {
  const t = JSON.stringify(nativo ? { ...actual, serie: ++serie } : actual);
  try {
    medio.escribir(CLAVE, t);
    if (problema === 'sin-guardar') problema = '';
  } catch {
    problema = 'sin-guardar';
  }
  espejo?.(t);
}

export function iniciar(otroMedio?: Medio): void {
  if (otroMedio) medio = otroMedio;
  let texto: string | null = null;
  try {
    texto = medio.leer(CLAVE);
  } catch {
    problema = 'sin-guardar';
  }
  const leido = interpretar(texto);
  serie = serieDe(texto);
  vacio = !leido;
  if (leido) {
    actual = leido;
    if (modo !== 'aula') {
      try {
        medio.escribir(RESPALDO, texto!);
      } catch {
        /* Sin espacio para la copia: el progreso principal sigue bien. */
      }
    }
  } else if (texto) {
    // Había algo pero no se entiende: se aparta sin borrarlo y se usa la última copia buena.
    let copia: Estado | null = null;
    try {
      medio.escribir(DANADO, texto);
      copia = interpretar(medio.leer(RESPALDO));
    } catch {
      /* Seguimos con lo que haya. */
    }
    problema = copia ? 'recuperado' : 'danado';
    if (copia) actual = copia;
    vacio = !copia;
    guardar();
  }
  actual = { ...actual, vidas: vidasAlDia(actual.vidas, Date.now()) };
  alAbrir = actual;
  addEventListener('storage', (ev) => {
    if (ev.key !== CLAVE && ev.key !== null) return;
    // Otra pestaña guardó: se usa lo suyo. Si borró todo, se empieza de cero también aquí.
    actual = interpretar(ev.newValue) ?? estadoNuevo();
    avisar();
  });
}

export const ver = (): Estado => actual;
export const verProblema = () => problema;
export function olvidarProblema(): void {
  problema = '';
  avisar();
}

export function cambiar(f: (e: Estado) => Estado): Estado {
  const nuevo = f(actual);
  if (nuevo === actual) return actual;
  actual = nuevo;
  guardar();
  avisar();
  return actual;
}

export function usarEstado(): Estado {
  const [, tocar] = useState(0);
  const pintada = vuelta;
  useEffect(() => {
    const f = () => tocar((n) => n + 1);
    oyentes.add(f);
    // Cambió entre pintar y empezar a escuchar: ese aviso se perdió.
    if (pintada !== vuelta) f();
    return () => void oyentes.delete(f);
  }, []);
  return actual;
}

/** Avisa cada vez que cambia algo. */
export function alCambiar(f: () => void): void {
  oyentes.add(f);
}

export const exportar = (): string => JSON.stringify({ app: 'EduLoop', ...progresoDe(actual), ajustes: actual.ajustes }, null, 1);

/** Lee un archivo exportado. Lanza un mensaje para la persona si no sirve. */
export function leerArchivo(texto: string): Estado {
  const e = interpretar(texto);
  if (!e) throw new Aviso('Ese archivo no es un progreso de EduLoop, o es de una versión más nueva. Busca uno que termine en .eduloop.json.');
  return e;
}
export const sumarProgreso = (otro: Estado) => cambiar((e) => combinar(e, otro));

/** Borra el avance, también de la última copia buena. Con cuenta, `cero` hace que se borre en los demás equipos. */
export function empezarDeCero(conCuenta = true): void {
  cambiar((e) => ({ ...estadoNuevo(), ajustes: e.ajustes, nube: conCuenta ? e.nube : null, cero: conCuenta && e.nube ? e.cero + 1 : 0 }));
  try {
    if (modo !== 'aula') for (const k of [RESPALDO, DANADO]) medio.escribir(k, '');
  } catch {
    /* Ya se avisa que este navegador no deja guardar. */
  }
}

/**
 * La copia manda si el navegador interno perdió los datos o quedó atrás: escribe a disco con unos segundos
 * de demora, y si el sistema cierra la app de golpe se pierde lo último.
 */
export function conectarEspejo(escribir: (t: string) => void, texto: string | null): void {
  espejo = escribir;
  const serieCopia = serieDe(texto);
  const copia = vacio || serieCopia > serie ? interpretar(texto) : null;
  if (!copia) return escribir(JSON.stringify({ ...actual, serie }));
  serie = Math.max(serie, serieCopia);
  vacio = false;
  if (problema === 'danado') problema = 'recuperado';
  cambiar((ahora) => ({
    // Llega un momento después de abrir: lo que se alcanzó a hacer se suma, no se pierde ni la pisa.
    ...(ahora === alAbrir ? copia : combinar(copia, ahora)),
    sesion: ahora.sesion === alAbrir.sesion ? copia.sesion : ahora.sesion,
    vidas: vidasAlDia(copia.vidas, Date.now()),
  }));
}
