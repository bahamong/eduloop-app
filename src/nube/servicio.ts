/** Llamadas a Firebase (Google): cuentas con correo y contraseña, y un documento por persona con su avance. */
import { Aviso } from '../nucleo/aviso.ts';

/** No se pudo hablar con el servicio. Se intenta más tarde. */
export class SinRed extends Error {}
/** La cuenta ya no deja entrar desde este equipo: cambió la contraseña o se borró. */
export class SesionVencida extends Error {}

export interface Entrada {
  uid: string;
  correo: string;
  renovar: string;
}

const { apiKey, projectId } = __NUBE__ ?? { apiKey: '', projectId: '' };
const CUENTAS = 'https://identitytoolkit.googleapis.com/v1/accounts';
const BASE = `projects/${projectId}/databases/(default)/documents`;
const DATOS = `https://firestore.googleapis.com/v1/${BASE}`;

interface Respuesta {
  ok: boolean;
  estado: number;
  /** Código del error, como EMAIL_EXISTS o FAILED_PRECONDITION. */
  codigo: string;
  // Lo que responde el servicio se valida donde se usa.
  datos: Record<string, any>;
}

async function pedir(url: string, opciones: RequestInit): Promise<Respuesta> {
  let r: Response;
  let datos: Record<string, any>;
  try {
    r = await fetch(url, { ...opciones, cache: 'no-store', signal: AbortSignal.timeout(20_000) });
    const x = (await r.json()) as Record<string, any> | Record<string, any>[];
    // Las lecturas llegan en una lista, aunque se pida un solo documento.
    datos = (Array.isArray(x) ? x[0] : x) ?? {};
  } catch {
    throw new SinRed();
  }
  if (r.status >= 500) throw new SinRed();
  const error = datos.error as { message?: string; status?: string } | undefined;
  const codigo = String((url.startsWith(DATOS) ? error?.status : error?.message) ?? '').split(' ')[0]!;
  return { ok: r.ok, estado: r.status, codigo, datos };
}
const json = (cuerpo: unknown, permiso = ''): RequestInit => ({
  method: 'POST',
  // El idioma es para los correos que envía el servicio.
  headers: { 'Content-Type': 'application/json', ...(permiso ? { Authorization: `Bearer ${permiso}` } : { 'X-Firebase-Locale': 'es' }) },
  body: JSON.stringify(cuerpo),
});

const EXPLICADOS: Record<string, string> = {
  EMAIL_EXISTS: 'Ya hay una cuenta con ese correo. Elige «Entrar» y escribe su contraseña.',
  INVALID_LOGIN_CREDENTIALS: 'El correo y la contraseña no coinciden. Revísalos, o toca «Olvidé mi contraseña».',
  INVALID_EMAIL: 'Ese correo no está bien escrito. Debe parecerse a nombre@correo.com.',
  MISSING_EMAIL: 'Escribe tu correo arriba para enviarte el enlace.',
  WEAK_PASSWORD: 'Esa contraseña es muy corta. Usa ocho caracteres o más.',
  USER_DISABLED: 'Esta cuenta está desactivada.',
  TOO_MANY_ATTEMPTS_TRY_LATER: 'Hubo demasiados intentos. Espera unos minutos y prueba otra vez.',
  RESET_PASSWORD_EXCEED_LIMIT: 'Hoy ya se enviaron demasiados correos. Inténtalo mañana.',
};
EXPLICADOS.INVALID_PASSWORD = EXPLICADOS.EMAIL_NOT_FOUND = EXPLICADOS.INVALID_LOGIN_CREDENTIALS!;

function rechazar(r: Respuesta): never {
  if (EXPLICADOS[r.codigo]) throw new Aviso(EXPLICADOS[r.codigo]);
  if (r.estado === 429 || r.codigo === 'RESOURCE_EXHAUSTED') throw new Aviso('El servicio gratuito de cuentas llegó a su límite de hoy. Tu avance sigue en este equipo y se subirá después.');
  console.error('Respuesta del servicio de cuentas', r.estado, r.codigo);
  throw new Aviso('El servicio de cuentas rechazó el pedido. Tu avance sigue en este equipo. Si pasa de nuevo, cuéntalo en Acerca de EduLoop.');
}

// El permiso de una hora vive solo en la memoria.
let permiso = { uid: '', texto: '', vence: 0 };

async function conClave(accion: 'signUp' | 'signInWithPassword', correo: string, clave: string): Promise<Entrada> {
  const r = await pedir(`${CUENTAS}:${accion}?key=${apiKey}`, json({ email: correo, password: clave, returnSecureToken: true }));
  if (!r.ok) rechazar(r);
  const { localId, email, idToken, refreshToken, expiresIn } = r.datos as Record<string, string>;
  permiso = { uid: localId!, texto: idToken!, vence: Date.now() + Number(expiresIn) * 1000 };
  return { uid: localId!, correo: email ?? correo, renovar: refreshToken! };
}
export const crearCuenta = (correo: string, clave: string) => conClave('signUp', correo, clave);
export const entrar = (correo: string, clave: string) => conClave('signInWithPassword', correo, clave);

export async function enviarEnlace(correo: string): Promise<void> {
  const r = await pedir(`${CUENTAS}:sendOobCode?key=${apiKey}`, json({ requestType: 'PASSWORD_RESET', email: correo }));
  // Que no exista no se dice: sería contarle a cualquiera quién tiene cuenta.
  if (!r.ok && r.codigo !== 'EMAIL_NOT_FOUND') rechazar(r);
}

/** Permisos para hablar con la cuenta, que se renuevan solos. */
export function abrir(quien: Pick<Entrada, 'uid' | 'renovar'>, alRenovar: (renovar: string) => void) {
  const pase = async (nuevo = false): Promise<string> => {
    if (!nuevo && permiso.uid === quien.uid && permiso.vence - Date.now() > 300_000) return permiso.texto;
    if (!quien.renovar) throw new SesionVencida();
    const r = await pedir(`https://securetoken.googleapis.com/v1/token?key=${apiKey}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({ grant_type: 'refresh_token', refresh_token: quien.renovar }).toString(),
    });
    if (!r.ok) {
      if (/^(TOKEN_EXPIRED|USER_DISABLED|USER_NOT_FOUND|INVALID_REFRESH_TOKEN|MISSING_REFRESH_TOKEN|INVALID_GRANT)/.test(r.codigo)) throw new SesionVencida();
      rechazar(r);
    }
    const { id_token, refresh_token, expires_in } = r.datos as Record<string, string>;
    permiso = { uid: quien.uid, texto: id_token!, vence: Date.now() + Number(expires_in) * 1000 };
    if (refresh_token && refresh_token !== quien.renovar) alRenovar((quien.renovar = refresh_token));
    return permiso.texto;
  };
  const conPase = async (hacer: (p: string) => Promise<Respuesta>) => {
    const r = await hacer(await pase());
    return r.estado === 401 ? hacer(await pase(true)) : r;
  };
  const nombre = `${BASE}/progresos/${quien.uid}`;
  const confirmar = (escritura: object) => conPase((p) => pedir(`${DATOS}:commit`, json({ writes: [escritura] }, p)));
  return {
    async leer(): Promise<{ texto: string; version: string } | null> {
      const r = await conPase((p) => pedir(`${DATOS}:batchGet`, json({ documents: [nombre] }, p)));
      if (!r.ok) rechazar(r);
      const { found, missing } = r.datos;
      if (missing) return null;
      if (!found) throw new SinRed();
      return { texto: String(found.fields?.datos?.stringValue ?? ''), version: String(found.updateTime) };
    },
    async escribir(texto: string, version: string | null): Promise<boolean> {
      const r = await confirmar({ update: { name: nombre, fields: { datos: { stringValue: texto } } }, currentDocument: version ? { updateTime: version } : { exists: false } });
      if (/^(FAILED_PRECONDITION|ALREADY_EXISTS|ABORTED|NOT_FOUND)$/.test(r.codigo)) return false;
      if (!r.ok) rechazar(r);
      return true;
    },
    async comprobar(): Promise<void> {
      const r = await pedir(`${CUENTAS}:lookup?key=${apiKey}`, json({ idToken: await pase() }));
      if (!r.ok) throw new SesionVencida();
    },
    /** Borra el avance guardado y después la cuenta. */
    async borrar(): Promise<void> {
      const r = await confirmar({ delete: nombre });
      if (!r.ok) rechazar(r);
      const c = await pedir(`${CUENTAS}:delete?key=${apiKey}`, json({ idToken: await pase() }));
      if (!c.ok) rechazar(c);
      permiso = { uid: '', texto: '', vence: 0 };
    },
  };
}
