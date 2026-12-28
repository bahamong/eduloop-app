import { useEffect, useState } from 'preact/hooks';
import { combinar, estadoNuevo, sanear, type Estado } from '../nucleo/estado.ts';
import { vidasAlDia } from '../nucleo/vidas.ts';
import { modo } from '../plataforma/modo.ts';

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
const oyentes = new Set<() => void>();
const avisar = () => oyentes.forEach((f) => f());

function interpretar(t: string | null): Estado | null {
  if (!t) return null;
  try {
    return sanear(JSON.parse(t));
  } catch {
    return null;
  }
}

function guardar(): void {
  const t = JSON.stringify(actual);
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
    guardar();
  }
  actual = { ...actual, vidas: vidasAlDia(actual.vidas, Date.now()) };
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
  useEffect(() => {
    const f = () => tocar((n) => n + 1);
    oyentes.add(f);
    return () => void oyentes.delete(f);
  }, []);
  return actual;
}

export const exportar = (): string => JSON.stringify({ app: 'EduLoop', ...actual, sesion: null }, null, 1);

/** Lee un archivo exportado. Lanza un mensaje para la persona si no sirve. */
export function leerArchivo(texto: string): Estado {
  const e = interpretar(texto);
  if (!e) throw new Error('Ese archivo no es un progreso de EduLoop, o es de una versión más nueva. Busca uno que termine en .eduloop.json.');
  return e;
}
export const sumarProgreso = (otro: Estado) => cambiar((e) => combinar(e, otro));
export const empezarDeCero = () => cambiar((e) => ({ ...estadoNuevo(), ajustes: e.ajustes }));

export function conectarEspejo(escribir: (t: string) => void, texto: string | null): void {
  espejo = escribir;
  const copia = interpretar(texto);
  if (copia && !Object.keys(actual.preguntas).length && !Object.keys(actual.lecciones).length) cambiar(() => copia);
  else escribir(JSON.stringify(actual));
}
