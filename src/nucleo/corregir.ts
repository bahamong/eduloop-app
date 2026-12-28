import type { Pregunta, Respuesta } from './tipos.ts';

export interface Resultado {
  bien: boolean;
  /** Se aceptó con un error de escritura. */
  casi?: boolean;
}

/** Minúsculas, sin tildes, sin signos ni artículo inicial. */
export function normalizar(t: string): string {
  return t
    .toLowerCase()
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .replace(/[^\p{L}\p{N}+#]+/gu, ' ')
    .trim()
    .replace(/^(el|la|los|las|un|una) (?=\S)/, '');
}

/** ¿Se llega de una palabra a la otra con un solo cambio (o dos letras vecinas invertidas)? */
export function aUnCambio(a: string, b: string): boolean {
  if (a === b) return true;
  if (Math.abs(a.length - b.length) > 1) return false;
  let i = 0;
  while (i < a.length && a[i] === b[i]) i++;
  if (a.length === b.length) {
    if (a.slice(i + 1) === b.slice(i + 1)) return true;
    return a[i] === b[i + 1] && a[i + 1] === b[i] && a.slice(i + 2) === b.slice(i + 2);
  }
  return a.length > b.length ? a.slice(i + 1) === b.slice(i) : a.slice(i) === b.slice(i + 1);
}

/** Lee "6,5", "6.5", "43.200", "1.234,5" o "12 días". Devuelve null si no hay un número claro. */
export function leerNumero(t: string): number | null {
  // Un punto seguido de tres cifras separa miles, salvo que empiece por cero ("0.125").
  const sinMiles = t.replace(/\s+/g, '').replace(/(?<![\d.,])([1-9]\d{0,2})((?:\.\d{3})+)(?![\d.])/, (_, n: string, r: string) => n + r.replaceAll('.', ''));
  const m = sinMiles.match(/^[^\d.,-]*(-?\d+(?:[.,]\d+)?|-?[.,]\d+)[^\d.,]*$/);
  return m ? Number(m[1]!.replace(',', '.')) : null;
}

const mismos = (a: Respuesta, b: number[]) => Array.isArray(a) && a.length === b.length && a.every((v, i) => v === b[i]);

export function solucion(p: Pregunta): Respuesta {
  switch (p.tipo) {
    case 'opcion':
      return p.correcta;
    case 'ordenar':
      return p.pasos.map((_, i) => i);
    case 'conectar':
      return p.pares.map((_, i) => i);
    case 'clasificar':
      return p.grupos.flatMap((g, i) => g.items.map(() => i));
    case 'completar':
      return p.respuestas[0]!;
    case 'calcular':
      return String(p.valor);
  }
}

export function corregir(p: Pregunta, r: Respuesta | undefined): Resultado {
  if (r === undefined) return { bien: false };
  switch (p.tipo) {
    case 'opcion':
      return { bien: r === p.correcta };
    case 'conectar': {
      // Dos pares pueden compartir el texto de la derecha: vale cualquiera de los dos.
      if (!Array.isArray(r) || r.length !== p.pares.length) return { bien: false };
      return { bien: r.every((d, i) => p.pares[d]?.[1] === p.pares[i]![1]) };
    }
    case 'ordenar':
    case 'clasificar':
      return { bien: mismos(r, solucion(p) as number[]) };
    case 'calcular': {
      const n = leerNumero(String(r));
      return { bien: n !== null && Math.abs(n - p.valor) < 0.0051 };
    }
    case 'completar': {
      const dada = normalizar(String(r));
      if (!dada) return { bien: false };
      const validas = p.respuestas.map(normalizar);
      if (validas.includes(dada)) return { bien: true };
      return validas.some((v) => v.length >= 6 && aUnCambio(v, dada)) ? { bien: true, casi: true } : { bien: false };
    }
  }
}
