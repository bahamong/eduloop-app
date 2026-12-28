import { generateKeyPairSync, createVerify } from 'node:crypto';
import { expect, test } from 'vitest';
import { abrir, REGLAS } from '../../herramientas/firebase.ts';

const { privateKey, publicKey } = generateKeyPairSync('rsa', { modulusLength: 2048, privateKeyEncoding: { type: 'pkcs8', format: 'pem' }, publicKeyEncoding: { type: 'spki', format: 'pem' } });
const llave = JSON.stringify({ project_id: 'prueba', client_email: 'admin@prueba.example', private_key: privateKey });

/** Google de mentira: revisa la firma y guarda las reglas como el de verdad. */
function google(reglas: string) {
  const conjuntos: Record<string, string> = { 'projects/prueba/rulesets/1': reglas };
  let publicado = 'projects/prueba/rulesets/1';
  const pedir = (async (url: string, o: { method?: string; body?: unknown; headers?: Record<string, string> } = {}) => {
    const dar = (x: object, status = 200) => new Response(JSON.stringify(x), { status });
    const u = new URL(url);
    if (u.hostname === 'oauth2.googleapis.com') {
      const [a, b, firma] = (o.body as URLSearchParams).get('assertion')!.split('.');
      return createVerify('RSA-SHA256').update(`${a}.${b}`).verify(publicKey, firma!, 'base64url') ? dar({ access_token: 'pase' }) : dar({}, 400);
    }
    if (o.headers?.Authorization !== 'Bearer pase') return dar({}, 401);
    const cuerpo = o.body ? JSON.parse(o.body as string) : null;
    const ruta = u.pathname.replace('/v1/', '');
    if (o.method === 'POST' && ruta === 'projects/prueba/rulesets') {
      conjuntos['projects/prueba/rulesets/2'] = cuerpo.source.files[0].content;
      return dar({ name: 'projects/prueba/rulesets/2' });
    }
    if (ruta === 'projects/prueba/releases/cloud.firestore') {
      if (o.method === 'PATCH') publicado = cuerpo.release.rulesetName;
      return dar({ rulesetName: publicado });
    }
    if (conjuntos[ruta]) return dar({ source: { files: [{ content: conjuntos[ruta] }] } });
    if (ruta.endsWith('accounts:query')) return dar({ recordsCount: '7' });
    if (ruta.endsWith(':runAggregationQuery')) return dar([{ result: { aggregateFields: { n: { integerValue: '5' } } } }]);
    return dar({ error: { status: 'NOT_FOUND' } }, 404);
  }) as unknown as typeof fetch;
  return pedir;
}

test('avisa si las reglas publicadas son otras, y las publica', async () => {
  const f = await abrir(llave, google('allow read, write: if true;'));
  expect(await f.reglasAlDia()).toBe(false);
  await f.publicarReglas();
  expect(await f.reglasAlDia()).toBe(true);
  expect(await f.cuentas()).toBe(7);
  expect(await f.avances()).toBe(5);
});

test('los espacios de más al pegar las reglas no cuentan como diferencia', async () => {
  expect(await (await abrir(llave, google(`\n${REGLAS.replaceAll('\n', '\r\n')}\n`))).reglasAlDia()).toBe(true);
});

test('una llave mal pegada se explica sin mostrarla', async () => {
  const e = await abrir('{"private_key": "secreto"', google('')).catch((x: Error) => x.message);
  expect(e).toContain('FIREBASE_ADMIN no es el archivo .json completo');
  expect(e).not.toContain('secreto');
});
