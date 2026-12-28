import type { Medio } from '../estado/almacen.ts';
import { estadoNuevo, type Estado } from '../nucleo/estado.ts';
import type { aula } from './modo.ts';

type Api = NonNullable<typeof aula>;
/** Límite de `cmi.suspend_data` en SCORM 1.2. */
export const TOPE = 4096;

/** Solo letras sin tilde ni eñe, escritas como \\u00f3: hay aulas que dañan las demás al guardar. */
const llano = (x: Estado) => JSON.stringify(x).replace(/[\u007f-\uffff]/g, (c) => `\\u${c.charCodeAt(0).toString(16).padStart(4, '0')}`);

/** Quita lo prescindible hasta que quepa. El avance y la nota nunca se quitan. */
export function achicar(e: Estado): string {
  const dias = Object.fromEntries(Object.entries(e.dias).slice(-8));
  const intentos: Estado[] = [
    { ...e, perfil: { nombre: '', foto: '' }, dias },
    { ...e, perfil: { nombre: '', foto: '' }, dias: {} },
    { ...e, perfil: { nombre: '', foto: '' }, dias: {}, sesion: null },
  ];
  return intentos.map(llano).find((t) => t.length <= TOPE) ?? llano({ ...intentos[2]!, preguntas: {} });
}

/** Guarda en el aula virtual (SCORM 1.2) en vez del navegador, y le entrega la nota del examen. */
export function conectarAula(api: Api | null, modulo: string): Medio {
  if (!api || api.LMSInitialize('') === 'false') {
    // Se abrió fuera de un aula: funciona, pero sin guardar.
    return { leer: () => null, escribir: () => { throw new Error('No hay aula virtual'); } };
  }
  const nombre = api.LMSGetValue('cmi.core.student_name').split(',').reverse().join(' ').trim();
  if (['', 'not attempted'].includes(api.LMSGetValue('cmi.core.lesson_status'))) api.LMSSetValue('cmi.core.lesson_status', 'incomplete');
  let cerrada = false;
  const cerrar = () => {
    if (cerrada) return;
    cerrada = true;
    // Al volver a entrar, el aula entrega lo guardado en vez de empezar de nuevo.
    api.LMSSetValue('cmi.core.exit', 'suspend');
    api.LMSCommit('');
    api.LMSFinish('');
  };
  addEventListener('pagehide', cerrar);
  return {
    leer(clave) {
      if (clave !== 'eduloop') return null;
      const t = api.LMSGetValue('cmi.suspend_data');
      try {
        const e = t ? (JSON.parse(t) as Estado) : estadoNuevo();
        return JSON.stringify({ ...e, perfil: { nombre, foto: '' } });
      } catch {
        return t; // Está dañado: que lo resuelva el almacén y avise.
      }
    },
    escribir(clave, valor) {
      if (clave !== 'eduloop' || cerrada) return;
      const e = JSON.parse(valor) as Estado;
      if (api.LMSSetValue('cmi.suspend_data', achicar(e)) === 'false') throw new Error('El aula no guardó');
      const ex = e.examenes[modulo];
      if (ex) {
        api.LMSSetValue('cmi.core.score.min', '0');
        api.LMSSetValue('cmi.core.score.max', '100');
        api.LMSSetValue('cmi.core.score.raw', String(ex.mejor));
        if (ex.aprobado) api.LMSSetValue('cmi.core.lesson_status', 'passed');
      }
      api.LMSCommit('');
    },
  };
}
