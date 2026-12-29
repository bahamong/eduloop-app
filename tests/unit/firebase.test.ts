import { generateKeyPairSync, createVerify } from 'node:crypto';
import { expect, test } from 'vitest';
import { open, RULES } from '../../tools/firebase.ts';

const { privateKey, publicKey } = generateKeyPairSync('rsa', { modulusLength: 2048, privateKeyEncoding: { type: 'pkcs8', format: 'pem' }, publicKeyEncoding: { type: 'spki', format: 'pem' } });
const key = JSON.stringify({ project_id: 'test', client_email: 'admin@test.example', private_key: privateKey });

/** A pretend Google: it checks the signature and keeps the rules like the real one. */
function google(rules: string) {
  const sets: Record<string, string> = { 'projects/test/rulesets/1': rules };
  let published = 'projects/test/rulesets/1';
  return (async (url: string, o: { method?: string; body?: unknown; headers?: Record<string, string> } = {}) => {
    const give = (x: object, status = 200) => new Response(JSON.stringify(x), { status });
    const u = new URL(url);
    if (u.hostname === 'oauth2.googleapis.com') {
      const [a, b, signature] = (o.body as URLSearchParams).get('assertion')!.split('.');
      return createVerify('RSA-SHA256').update(`${a}.${b}`).verify(publicKey, signature!, 'base64url') ? give({ access_token: 'pass' }) : give({}, 400);
    }
    if (o.headers?.Authorization !== 'Bearer pass') return give({}, 401);
    const body = o.body ? JSON.parse(o.body as string) : null;
    const path = u.pathname.replace('/v1/', '');
    if (o.method === 'POST' && path === 'projects/test/rulesets') {
      sets['projects/test/rulesets/2'] = body.source.files[0].content;
      return give({ name: 'projects/test/rulesets/2' });
    }
    if (path === 'projects/test/releases/cloud.firestore') {
      if (o.method === 'PATCH') published = body.release.rulesetName;
      return give({ rulesetName: published });
    }
    if (sets[path]) return give({ source: { files: [{ content: sets[path] }] } });
    if (path.endsWith('accounts:query')) return give({ recordsCount: '7' });
    if (path.endsWith(':runAggregationQuery')) return give([{ result: { aggregateFields: { n: { integerValue: '5' } } } }]);
    return give({ error: { status: 'NOT_FOUND' } }, 404);
  }) as unknown as typeof fetch;
}

test('says whether the published rules are different, and publishes them', async () => {
  const f = await open(key, google('allow read, write: if true;'));
  expect(await f.rulesUpToDate()).toBe(false);
  await f.publishRules();
  expect(await f.rulesUpToDate()).toBe(true);
  expect(await f.accounts()).toBe(7);
  expect(await f.saved()).toBe(5);
});

test('extra spaces from pasting the rules do not count as a difference', async () => {
  expect(await (await open(key, google(`\n${RULES.replaceAll('\n', '\r\n')}\n`))).rulesUpToDate()).toBe(true);
});

test('a key pasted wrong is explained without showing it', async () => {
  const e = await open('{"private_key": "secret"', google('')).catch((x: Error) => x.message);
  expect(e).toContain('FIREBASE_ADMIN is not the complete .json file');
  expect(e).not.toContain('secret');
});
