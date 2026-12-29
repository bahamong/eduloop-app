/**
 * The saved format, and the only file that knows it.
 *
 * EduLoop was written in Spanish at first, and so were the names in the data it saves: `puntos` is points, `vidas` is
 * lives. Those names can't change. They are in the storage of everyone who already uses the app, in the files people
 * exported, in Moodle, and in the accounts that apps already installed keep reading and writing.
 * So the rest of the code uses English names, and this file translates in both directions.
 */
import type { QuestionMark } from './review.ts';
import { MAX_LIVES } from './lives.ts';
import { progressOf, VERSION, type Link, type Progress, type Session, type State } from './state.ts';
import type { Answer } from './types.ts';

/** The ids that are saved, and what the code and the links call them. A new module doesn't need to be here. */
const SAVED_IDS: Record<string, string> = {
  proceso: 'process',
  modelos: 'models',
  agilidad: 'agile',
  requisitos: 'requirements',
  diseno: 'design',
  construccion: 'construction',
  pruebas: 'testing',
  despliegue: 'deployment',
  mantenimiento: 'maintenance',
  gestion: 'management',
  repaso: 'review',
};
const OWN_IDS = Object.fromEntries(Object.entries(SAVED_IDS).map(([saved, own]) => [own, saved]));
const rename = (names: Record<string, string>) => (id: string) => id.replace(/^[a-z]+/, (w) => names[w] ?? w);
/** From a saved id, like `proceso-b.3`, to the one the code uses, `process-b.3`. */
export const fromSavedId = rename(SAVED_IDS);
export const toSavedId = rename(OWN_IDS);

const SESSIONS = { leccion: 'lesson', repaso: 'review', examen: 'exam' } as const;
const THEMES = { auto: 'auto', claro: 'light', oscuro: 'dark' } as const;
const inverse = <K extends string, V extends string>(o: Record<K, V>) => Object.fromEntries(Object.entries(o).map(([k, v]) => [v, k])) as Record<V, K>;
const SAVED_SESSIONS = inverse(SESSIONS);
const SAVED_THEMES = inverse(THEMES);

type Loose = Record<string, unknown>;

// --- Write ---

function map<T>(x: Record<string, T>, key: (k: string) => string, write: (v: T) => unknown): Loose {
  return Object.fromEntries(Object.entries(x).map(([k, v]) => [key(k), write(v)]));
}

export const writeProgress = (p: Progress): Loose => ({
  v: p.v,
  cero: p.resets,
  perfil: { nombre: p.profile.name, foto: p.profile.photo },
  puntos: p.points,
  vidas: { n: p.lives.n, desde: p.lives.since },
  lecciones: map(p.lessons, toSavedId, (m) => ({ leida: m.read, hecha: m.done, mejor: m.best })),
  preguntas: map(p.questions, toSavedId, (m) => ({ a: m.right, f: m.wrong, caja: m.box, toca: m.due, u: m.last })),
  examenes: map(p.exams, toSavedId, (m) => ({ mejor: m.best, intentos: m.attempts, ultimo: m.last, aprobado: m.passed })),
  dias: map(p.days, String, (m) => ({ p: m.points, a: m.right, f: m.wrong })),
});

const writeSession = (s: Session): Loose => ({
  tipo: SAVED_SESSIONS[s.type],
  id: toSavedId(s.id),
  cola: s.queue.map(toSavedId),
  pos: s.pos,
  total: s.total,
  falladas: s.missed.map(toSavedId),
  puntos: s.points,
  respuestas: map(s.answers, toSavedId, (a) => a),
  semilla: s.seed,
});

const writeSettings = (s: State['settings']): Loose => ({
  tema: SAVED_THEMES[s.theme],
  contraste: s.contrast,
  dislexia: s.dyslexia,
  escala: s.scale,
  vidas: s.lives,
  aviso: s.reminder,
  idioma: s.language,
});

const writeLink = (l: Link): Loose => ({
  uid: l.uid,
  correo: l.email,
  renovar: l.refresh,
  equipo: l.device,
  n: l.n,
  visto: l.seen,
  base: l.base && writeProgress(l.base),
  pendiente: l.pending && writeProgress(l.pending),
  cuando: l.when,
});

/** `serial` counts the saves in the apps, to know which copy is newer. */
export const serialize = (s: State, serial?: number): string =>
  JSON.stringify({ ...writeProgress(s), sesion: s.session && writeSession(s.session), ajustes: writeSettings(s.settings), nube: s.link && writeLink(s.link), ...(serial !== undefined && { serie: serial }) });

/** The file people save from Settings. */
export const serializeFile = (s: State): string => JSON.stringify({ app: 'EduLoop', ...writeProgress(s), ajustes: writeSettings(s.settings) }, null, 1);

/** The document in the account: the progress, and the last upload of each device. */
export const serializeAccount = (p: Progress, devices: Record<string, number>): string => JSON.stringify({ ...writeProgress(p), equipos: devices });

/** The limit of `cmi.suspend_data` in SCORM 1.2. */
export const LMS_LIMIT = 4096;

/** Plain letters only, the rest written as \\u00f3: some learning platforms damage the others when saving. */
const plain = (s: State) => serialize(s).replace(/[\u007f-\uffff]/g, (c) => `\\u${c.charCodeAt(0).toString(16).padStart(4, '0')}`);

/** For a learning platform: drops what can be spared until it fits. The progress and the grade are never dropped. */
export function serializeLms(s: State): string {
  const nobody = { name: '', photo: '' };
  const attempts: State[] = [
    { ...s, profile: nobody, days: Object.fromEntries(Object.entries(s.days).slice(-8)) },
    { ...s, profile: nobody, days: {} },
    { ...s, profile: nobody, days: {}, session: null },
  ];
  return attempts.map(plain).find((x) => x.length <= LMS_LIMIT) ?? plain({ ...attempts[2]!, questions: {} });
}

// --- Read, without trusting what is there ---

const isObject = (x: unknown): x is Loose => typeof x === 'object' && x !== null && !Array.isArray(x);
const obj = (x: unknown): Loose => (isObject(x) ? x : {});
const num = (x: unknown, min = 0, max = Number.MAX_SAFE_INTEGER, otherwise = min): number =>
  typeof x === 'number' && Number.isFinite(x) ? Math.min(max, Math.max(min, x)) : otherwise;
const int = (x: unknown, min = 0, max = Number.MAX_SAFE_INTEGER, otherwise = min) => Math.round(num(x, min, max, otherwise));
const str = (x: unknown, max: number): string => (typeof x === 'string' ? x.slice(0, max) : '');
const ids = (x: unknown): string[] => (Array.isArray(x) ? x.filter((v): v is string => typeof v === 'string').map(fromSavedId) : []);
const pick = <V>(names: Record<string, V>, x: unknown): V | undefined => (typeof x === 'string' && Object.hasOwn(names, x) ? names[x] : undefined);

const ID = /^[a-z0-9][a-z0-9.-]{0,59}$/;
const PHOTO = /^data:image\/(webp|jpeg|png);base64,[A-Za-z0-9+/=]+$/;
function read<T>(x: unknown, key: RegExp, one: (v: Loose) => T): Record<string, T> {
  const r: Record<string, T> = {};
  for (const [k, v] of Object.entries(obj(x))) if (key.test(k) && isObject(v)) r[fromSavedId(k)] = one(v);
  return r;
}

function readSession(x: unknown): Session | null {
  if (!isObject(x)) return null;
  const queue = ids(x.cola);
  const type = pick(SESSIONS, x.tipo);
  if (!type || !queue.length || typeof x.id !== 'string') return null;
  const answers: Record<string, Answer> = {};
  for (const [k, v] of Object.entries(obj(x.respuestas))) {
    if (typeof v === 'number' || typeof v === 'string') answers[fromSavedId(k)] = v;
    else if (Array.isArray(v) && v.every((n) => typeof n === 'number')) answers[fromSavedId(k)] = v as number[];
  }
  return {
    type,
    id: fromSavedId(x.id),
    queue,
    pos: int(x.pos, 0, queue.length - 1),
    total: int(x.total, queue.length, 999, queue.length),
    missed: ids(x.falladas),
    points: int(x.puntos),
    answers,
    seed: int(x.semilla),
  };
}

export function readProgress(x: unknown): Progress | null {
  const s = isObject(x) ? readState({ ...x, nube: null }) : null;
  return s && progressOf(s);
}

function readLink(x: unknown): Link | null {
  if (!isObject(x) || typeof x.uid !== 'string' || !x.uid || typeof x.equipo !== 'string' || !x.equipo) return null;
  return {
    uid: x.uid,
    email: str(x.correo, 320),
    refresh: str(x.renovar, 5000),
    device: x.equipo,
    n: int(x.n),
    seen: int(x.visto),
    base: readProgress(x.base),
    pending: readProgress(x.pendiente),
    when: num(x.cuando),
  };
}

/**
 * Turns anything into a valid state: what can't be understood is replaced by its starting value and the rest is kept.
 * Returns null if it doesn't look like EduLoop progress.
 */
export function readState(x: unknown): State | null {
  if (!isObject(x) || typeof x.v !== 'number' || x.v > VERSION) return null;
  const lives = obj(x.vidas);
  const settings = obj(x.ajustes);
  const profile = obj(x.perfil);
  const n = int(lives.n, 0, MAX_LIVES, MAX_LIVES);
  const photo = str(profile.foto, 200_000);
  return {
    v: VERSION,
    resets: int(x.cero),
    profile: { name: str(profile.nombre, 40), photo: PHOTO.test(photo) ? photo : '' },
    points: int(x.puntos),
    lives: { n, since: n === MAX_LIVES || typeof lives.desde !== 'number' ? null : num(lives.desde) },
    lessons: read(x.lecciones, ID, (m) => ({ read: num(m.leida), done: num(m.hecha), best: int(m.mejor, 0, 100) })),
    questions: read(x.preguntas, ID, (m): QuestionMark => ({ right: int(m.a), wrong: int(m.f), box: int(m.caja, 0, 5), due: int(m.toca), last: num(m.u) })),
    exams: read(x.examenes, ID, (m) => ({ best: int(m.mejor, 0, 100), attempts: int(m.intentos), last: int(m.ultimo, 0, 100), passed: num(m.aprobado) })),
    days: read(x.dias, /^\d{1,6}$/, (m) => ({ points: int(m.p), right: int(m.a), wrong: int(m.f) })),
    session: readSession(x.sesion),
    settings: {
      theme: pick(THEMES, settings.tema) ?? 'auto',
      contrast: settings.contraste === true,
      dyslexia: settings.dislexia === true,
      scale: Math.round(num(settings.escala, 90, 150, 100) / 10) * 10,
      lives: settings.vidas !== false,
      reminder: typeof settings.aviso === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(settings.aviso) ? settings.aviso : '',
      // Saved before there was a choice: until then the whole app was in Spanish.
      language: settings.idioma === 'en' ? 'en' : 'es',
    },
    link: readLink(x.nube),
  };
}

function parse(text: string | null): unknown {
  try {
    return JSON.parse(text || 'null');
  } catch {
    return null;
  }
}
export const deserialize = (text: string | null): State | null => readState(parse(text));
export const serialOf = (text: string | null): number => Number(obj(parse(text)).serie) || 0;

/** `newer` tells the data of a more recent EduLoop apart from data that makes no sense. */
export function deserializeAccount(text: string): { progress: Progress; devices: Record<string, number> } | { progress: null; newer: boolean } {
  const x = obj(parse(text));
  const progress = readProgress(x);
  if (!progress) return { progress, newer: typeof x.v === 'number' && x.v > VERSION };
  return { progress, devices: Object.fromEntries(Object.entries(obj(x.equipos)).filter((e): e is [string, number] => typeof e[1] === 'number')) };
}
