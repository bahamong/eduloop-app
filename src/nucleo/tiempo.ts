export const DIA_MS = 86_400_000;

/** Número de día en la hora local, para que el día cambie a medianoche de quien estudia. */
export function diaDe(ms: number): number {
  return Math.floor((ms - new Date(ms).getTimezoneOffset() * 60_000) / DIA_MS);
}

/** Fecha (mediodía UTC) que corresponde a un número de día. Sirve para escribir su nombre. */
export function fechaDeDia(dia: number): Date {
  return new Date(dia * DIA_MS + DIA_MS / 2);
}

export function reloj(ms: number): string {
  const s = Math.max(0, Math.ceil(ms / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}
