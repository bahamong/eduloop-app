/**
 * Administra el proyecto de Firebase de las cuentas. Corre en GitHub (flujo «Firebase») con el secreto FIREBASE_ADMIN.
 * Uso: node herramientas/firebase.ts revisar | reglas
 *
 * El registro de GitHub es público: aquí solo se escriben cantidades, nunca correos, nombres ni avances.
 */
import { createSign } from 'node:crypto';
import { readFileSync } from 'node:fs';

interface Llave {
  project_id: string;
  client_email: string;
  private_key: string;
}
type Pedir = typeof fetch;

export const REGLAS = readFileSync(`${import.meta.dirname}/../nube/firestore.rules`, 'utf8');
const igual = (a: string, b: string) => a.replace(/\s+/g, ' ').trim() === b.replace(/\s+/g, ' ').trim();

export async function abrir(texto: string, pedir: Pedir = fetch) {
  let llave: Llave;
  try {
    llave = JSON.parse(texto) as Llave;
    if (!llave.project_id || !llave.client_email || !llave.private_key) throw new Error();
  } catch {
    throw new Error('FIREBASE_ADMIN no es el archivo .json completo que descarga Firebase. Guárdalo otra vez.');
  }
  const b64 = (x: object) => Buffer.from(JSON.stringify(x)).toString('base64url');
  const ahora = Math.floor(Date.now() / 1000);
  const carta = `${b64({ alg: 'RS256', typ: 'JWT' })}.${b64({ iss: llave.client_email, scope: 'https://www.googleapis.com/auth/cloud-platform', aud: 'https://oauth2.googleapis.com/token', iat: ahora, exp: ahora + 600 })}`;
  const firma = createSign('RSA-SHA256').update(carta).sign(llave.private_key, 'base64url');
  const r = await pedir('https://oauth2.googleapis.com/token', { method: 'POST', body: new URLSearchParams({ grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion: `${carta}.${firma}` }) });
  if (!r.ok) throw new Error(`Google no aceptó la llave (${r.status}). Puede estar anulada: genera otra y reemplaza el secreto FIREBASE_ADMIN.`);
  const { access_token } = (await r.json()) as { access_token: string };

  const proyecto = `projects/${llave.project_id}`;
  async function api<T>(url: string, method = 'GET', cuerpo?: object): Promise<T> {
    const r = await pedir(url, { method, headers: { Authorization: `Bearer ${access_token}`, 'Content-Type': 'application/json' }, ...(cuerpo && { body: JSON.stringify(cuerpo) }) });
    if (!r.ok) throw new Error(`${method} ${new URL(url).hostname} respondió ${r.status}: ${((await r.json().catch(() => null)) as { error?: { status?: string } } | null)?.error?.status ?? ''}`);
    return (await r.json()) as T;
  }
  const RULES = 'https://firebaserules.googleapis.com/v1';
  const publicacion = `${proyecto}/releases/cloud.firestore`;

  async function reglasPublicadas(): Promise<string> {
    const { rulesetName } = await api<{ rulesetName: string }>(`${RULES}/${publicacion}`);
    const { source } = await api<{ source: { files: { content: string }[] } }>(`${RULES}/${rulesetName}`);
    return source.files.map((f) => f.content).join('\n');
  }
  return {
    reglasAlDia: async () => igual(await reglasPublicadas(), REGLAS),
    async publicarReglas(): Promise<void> {
      const { name } = await api<{ name: string }>(`${RULES}/${proyecto}/rulesets`, 'POST', { source: { files: [{ name: 'firestore.rules', content: REGLAS }] } });
      await api(`${RULES}/${publicacion}`, 'PATCH', { release: { name: publicacion, rulesetName: name } });
      if (!igual(await reglasPublicadas(), REGLAS)) throw new Error('Firebase sigue mostrando otras reglas después de publicarlas.');
    },
    cuentas: async () => Number((await api<{ recordsCount?: string }>(`https://identitytoolkit.googleapis.com/v1/${proyecto}/accounts:query`, 'POST', { returnUserInfo: false })).recordsCount ?? 0),
    async avances(): Promise<number> {
      const consulta = { structuredAggregationQuery: { structuredQuery: { from: [{ collectionId: 'progresos' }] }, aggregations: [{ alias: 'n', count: {} }] } };
      const [r] = await api<{ result: { aggregateFields: { n: { integerValue: string } } } }[]>(`https://firestore.googleapis.com/v1/${proyecto}/databases/(default)/documents:runAggregationQuery`, 'POST', consulta);
      return Number(r!.result.aggregateFields.n.integerValue);
    },
  };
}

if (import.meta.main) {
  const orden = process.argv[2] ?? 'revisar';
  if (!['revisar', 'reglas'].includes(orden)) throw new Error(`No conozco la orden ${orden}`);
  const f = await abrir(process.env.FIREBASE_ADMIN ?? '');
  if (orden === 'reglas') {
    await f.publicarReglas();
    console.log('Reglas publicadas.');
  }
  const alDia = await f.reglasAlDia();
  console.log(`Cuentas: ${await f.cuentas()}. Avances guardados: ${await f.avances()}. Reglas: ${alDia ? 'iguales a nube/firestore.rules' : 'DISTINTAS de nube/firestore.rules'}.`);
  if (!alDia) process.exitCode = 1;
}
