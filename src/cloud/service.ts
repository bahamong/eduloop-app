/** Calls to Firebase (Google): accounts with email and password, and one document per person with their progress. */
import { Notice } from '../core/notice.ts';
import { language, t } from '../i18n/language.ts';

/** The service couldn't be reached. It is tried again later. */
export class NoNetwork extends Error {}
/** The account no longer lets this device in: the password changed or the account was deleted. */
export class SessionExpired extends Error {}

export interface Entry {
  uid: string;
  email: string;
  refresh: string;
}

const { apiKey, projectId } = __CLOUD__ ?? { apiKey: '', projectId: '' };
const ACCOUNTS = 'https://identitytoolkit.googleapis.com/v1/accounts';
const BASE = `projects/${projectId}/databases/(default)/documents`;
const DATA = `https://firestore.googleapis.com/v1/${BASE}`;

interface Reply {
  ok: boolean;
  status: number;
  /** The error code, like EMAIL_EXISTS or FAILED_PRECONDITION. */
  code: string;
  // What the service answers is validated where it is used.
  data: Record<string, any>;
}

async function request(url: string, options: RequestInit): Promise<Reply> {
  let r: Response;
  let data: Record<string, any>;
  try {
    r = await fetch(url, { ...options, cache: 'no-store', signal: AbortSignal.timeout(20_000) });
    const x = (await r.json()) as Record<string, any> | Record<string, any>[];
    // Reads arrive in a list, even when only one document is asked for.
    data = (Array.isArray(x) ? x[0] : x) ?? {};
  } catch {
    throw new NoNetwork();
  }
  if (r.status >= 500) throw new NoNetwork();
  const error = data.error as { message?: string; status?: string } | undefined;
  const code = String((url.startsWith(DATA) ? error?.status : error?.message) ?? '').split(' ')[0]!;
  return { ok: r.ok, status: r.status, code, data };
}
const json = (body: unknown, permit = ''): RequestInit => ({
  method: 'POST',
  // The language is for the emails that the service sends.
  headers: { 'Content-Type': 'application/json', ...(permit ? { Authorization: `Bearer ${permit}` } : { 'X-Firebase-Locale': language }) },
  body: JSON.stringify(body),
});

function reject(r: Reply): never {
  // Older projects still tell a wrong password apart from an unknown email. Here they are the same thing.
  const code = r.code === 'INVALID_PASSWORD' || r.code === 'EMAIL_NOT_FOUND' ? 'INVALID_LOGIN_CREDENTIALS' : r.code;
  if (Object.hasOwn(t.account.service, code)) throw new Notice(() => t.account.service[code]!);
  if (r.status === 429 || r.code === 'RESOURCE_EXHAUSTED') throw new Notice(() => t.account.quota);
  console.error('Reply from the account service', r.status, r.code);
  throw new Notice(() => t.account.rejected);
}

// The one-hour permit lives only in memory.
let permit = { uid: '', text: '', expires: 0 };

async function withPassword(action: 'signUp' | 'signInWithPassword', email: string, password: string): Promise<Entry> {
  const r = await request(`${ACCOUNTS}:${action}?key=${apiKey}`, json({ email, password, returnSecureToken: true }));
  if (!r.ok) reject(r);
  const { localId, email: known, idToken, refreshToken, expiresIn } = r.data as Record<string, string>;
  permit = { uid: localId!, text: idToken!, expires: Date.now() + Number(expiresIn) * 1000 };
  return { uid: localId!, email: known ?? email, refresh: refreshToken! };
}
export const createAccount = (email: string, password: string) => withPassword('signUp', email, password);
export const signIn = (email: string, password: string) => withPassword('signInWithPassword', email, password);

export async function sendLink(email: string): Promise<void> {
  const r = await request(`${ACCOUNTS}:sendOobCode?key=${apiKey}`, json({ requestType: 'PASSWORD_RESET', email }));
  // We don't say that it doesn't exist: that would tell anyone who has an account.
  if (!r.ok && r.code !== 'EMAIL_NOT_FOUND') reject(r);
}

/** Permits to talk to the account, which renew themselves. */
export function open(who: Pick<Entry, 'uid' | 'refresh'>, onRefresh: (refresh: string) => void) {
  const pass = async (fresh = false): Promise<string> => {
    if (!fresh && permit.uid === who.uid && permit.expires - Date.now() > 300_000) return permit.text;
    if (!who.refresh) throw new SessionExpired();
    const r = await request(`https://securetoken.googleapis.com/v1/token?key=${apiKey}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({ grant_type: 'refresh_token', refresh_token: who.refresh }).toString(),
    });
    if (!r.ok) {
      if (/^(TOKEN_EXPIRED|USER_DISABLED|USER_NOT_FOUND|INVALID_REFRESH_TOKEN|MISSING_REFRESH_TOKEN|INVALID_GRANT)/.test(r.code)) throw new SessionExpired();
      reject(r);
    }
    const { id_token, refresh_token, expires_in } = r.data as Record<string, string>;
    permit = { uid: who.uid, text: id_token!, expires: Date.now() + Number(expires_in) * 1000 };
    if (refresh_token && refresh_token !== who.refresh) onRefresh((who.refresh = refresh_token));
    return permit.text;
  };
  const withPass = async (act: (p: string) => Promise<Reply>) => {
    const r = await act(await pass());
    return r.status === 401 ? act(await pass(true)) : r;
  };
  // The collection and its field have Spanish names since the first accounts: "progresos" is progress and "datos", data.
  const name = `${BASE}/progresos/${who.uid}`;
  const commit = (write: object) => withPass((p) => request(`${DATA}:commit`, json({ writes: [write] }, p)));
  return {
    async read(): Promise<{ text: string; version: string } | null> {
      const r = await withPass((p) => request(`${DATA}:batchGet`, json({ documents: [name] }, p)));
      if (!r.ok) reject(r);
      const { found, missing } = r.data;
      if (missing) return null;
      if (!found) throw new NoNetwork();
      return { text: String(found.fields?.datos?.stringValue ?? ''), version: String(found.updateTime) };
    },
    async write(text: string, version: string | null): Promise<boolean> {
      const r = await commit({ update: { name, fields: { datos: { stringValue: text } } }, currentDocument: version ? { updateTime: version } : { exists: false } });
      if (/^(FAILED_PRECONDITION|ALREADY_EXISTS|ABORTED|NOT_FOUND)$/.test(r.code)) return false;
      if (!r.ok) reject(r);
      return true;
    },
    async verify(): Promise<void> {
      const r = await request(`${ACCOUNTS}:lookup?key=${apiKey}`, json({ idToken: await pass() }));
      if (!r.ok) throw new SessionExpired();
    },
    /** Deletes the saved progress and then the account. */
    async remove(): Promise<void> {
      const r = await commit({ delete: name });
      if (!r.ok) reject(r);
      const c = await request(`${ACCOUNTS}:delete?key=${apiKey}`, json({ idToken: await pass() }));
      if (!c.ok) reject(c);
      permit = { uid: '', text: '', expires: 0 };
    },
  };
}
