/**
 * Manages the Firebase project of the accounts. It runs on GitHub (the “Firebase” workflow) with the FIREBASE_ADMIN secret.
 * Usage: node tools/firebase.ts check | rules
 *
 * The GitHub log is public: only amounts are written here, never emails, names or progress.
 */
import { createSign } from 'node:crypto';
import { readFileSync } from 'node:fs';

interface Key {
  project_id: string;
  client_email: string;
  private_key: string;
}
type Fetch = typeof fetch;

export const RULES = readFileSync(`${import.meta.dirname}/../cloud/firestore.rules`, 'utf8');
const same = (a: string, b: string) => a.replace(/\s+/g, ' ').trim() === b.replace(/\s+/g, ' ').trim();

export async function open(text: string, request: Fetch = fetch) {
  let key: Key;
  try {
    key = JSON.parse(text) as Key;
    if (!key.project_id || !key.client_email || !key.private_key) throw new Error();
  } catch {
    throw new Error('FIREBASE_ADMIN is not the complete .json file that Firebase downloads. Save it again.');
  }
  const b64 = (x: object) => Buffer.from(JSON.stringify(x)).toString('base64url');
  const now = Math.floor(Date.now() / 1000);
  const letter = `${b64({ alg: 'RS256', typ: 'JWT' })}.${b64({ iss: key.client_email, scope: 'https://www.googleapis.com/auth/cloud-platform', aud: 'https://oauth2.googleapis.com/token', iat: now, exp: now + 600 })}`;
  const signature = createSign('RSA-SHA256').update(letter).sign(key.private_key, 'base64url');
  const r = await request('https://oauth2.googleapis.com/token', { method: 'POST', body: new URLSearchParams({ grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion: `${letter}.${signature}` }) });
  if (!r.ok) throw new Error(`Google did not accept the key (${r.status}). It may have been revoked: generate another one and replace the FIREBASE_ADMIN secret.`);
  const { access_token } = (await r.json()) as { access_token: string };

  const project = `projects/${key.project_id}`;
  async function api<T>(url: string, method = 'GET', body?: object): Promise<T> {
    const r = await request(url, { method, headers: { Authorization: `Bearer ${access_token}`, 'Content-Type': 'application/json' }, ...(body && { body: JSON.stringify(body) }) });
    if (!r.ok) throw new Error(`${method} ${new URL(url).hostname} answered ${r.status}: ${((await r.json().catch(() => null)) as { error?: { status?: string } } | null)?.error?.status ?? ''}`);
    return (await r.json()) as T;
  }
  const API = 'https://firebaserules.googleapis.com/v1';
  const release = `${project}/releases/cloud.firestore`;

  async function publishedRules(): Promise<string> {
    const { rulesetName } = await api<{ rulesetName: string }>(`${API}/${release}`);
    const { source } = await api<{ source: { files: { content: string }[] } }>(`${API}/${rulesetName}`);
    return source.files.map((f) => f.content).join('\n');
  }
  return {
    rulesUpToDate: async () => same(await publishedRules(), RULES),
    async publishRules(): Promise<void> {
      const { name } = await api<{ name: string }>(`${API}/${project}/rulesets`, 'POST', { source: { files: [{ name: 'firestore.rules', content: RULES }] } });
      await api(`${API}/${release}`, 'PATCH', { release: { name: release, rulesetName: name } });
      if (!same(await publishedRules(), RULES)) throw new Error('Firebase still shows other rules after publishing them.');
    },
    accounts: async () => Number((await api<{ recordsCount?: string }>(`https://identitytoolkit.googleapis.com/v1/${project}/accounts:query`, 'POST', { returnUserInfo: false })).recordsCount ?? 0),
    /** How many people have progress saved. The collection is called "progresos". */
    async saved(): Promise<number> {
      const query = { structuredAggregationQuery: { structuredQuery: { from: [{ collectionId: 'progresos' }] }, aggregations: [{ alias: 'n', count: {} }] } };
      const [r] = await api<{ result: { aggregateFields: { n: { integerValue: string } } } }[]>(`https://firestore.googleapis.com/v1/${project}/databases/(default)/documents:runAggregationQuery`, 'POST', query);
      return Number(r!.result.aggregateFields.n.integerValue);
    },
  };
}

if (import.meta.main) {
  const order = process.argv[2] ?? 'check';
  if (!['check', 'rules'].includes(order)) throw new Error(`There is no "${order}" command`);
  const f = await open(process.env.FIREBASE_ADMIN ?? '');
  if (order === 'rules') {
    await f.publishRules();
    console.log('Rules published.');
  }
  const upToDate = await f.rulesUpToDate();
  console.log(`Accounts: ${await f.accounts()}. Saved progress: ${await f.saved()}. Rules: ${upToDate ? 'the same as cloud/firestore.rules' : 'DIFFERENT from cloud/firestore.rules'}.`);
  if (!upToDate) process.exitCode = 1;
}
