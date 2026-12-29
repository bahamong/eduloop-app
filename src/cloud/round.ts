import { progressOf, type Link, type Progress, type State } from '../core/state.ts';
import { deserializeAccount, serializeAccount } from '../core/saved.ts';
import { fingerprint, merge } from '../core/merge.ts';
import { Notice } from '../core/notice.ts';
import { t } from '../i18n/language.ts';

/** What a round needs from outside. The tests replace it with a make-believe server. */
export interface Ports {
  state(): State;
  change(f: (s: State) => State): unknown;
  /** What the account has saved, or null if there is nothing. */
  read(): Promise<{ text: string; version: string } | null>;
  /** Saves only if nobody wrote after `version`. Returns whether it was saved. */
  write(text: string, version: string | null): Promise<boolean>;
  /** Fails if the account no longer exists. */
  verify(): Promise<void>;
  now(): number;
}

function understand(text: string): { progress: Progress; devices: Record<string, number> } {
  const x = deserializeAccount(text);
  // Something that makes no sense is never written over.
  if (!x.progress) throw new Notice(() => (x.newer ? t.account.newerData : t.account.unreadable));
  return x;
}

/** There is something on this device that the account doesn't have yet. */
export const needsUpload = (s: State, now: number): boolean => s.link !== null && (!s.link.base || fingerprint(s, now) !== fingerprint(s.link.base, now));

/**
 * First it brings what the account has and joins it with what this device has; then it uploads the result if anything
 * changed. Each step is saved before going on, so it can be cut at any point.
 */
export async function round(p: Ports): Promise<void> {
  for (let attempt = 0; attempt < 6; attempt++) {
    const doc = await p.read();
    const s = p.state();
    const link = s.link;
    if (!link) return;
    if (!doc && link.base) await p.verify();
    const account = doc && understand(doc.text);
    const arrived = account?.devices[link.device] ?? 0;
    const note = (changes: Partial<Link>, progress?: Progress) =>
      p.change((x) => (x.link?.uid === link.uid ? { ...x, ...progress, session: progress && link.base && progress.resets !== x.resets ? null : x.session, link: { ...x.link, ...changes } } : x));

    let joined = progressOf(s);
    if (account) {
      const there = account.progress;
      // What is the last thing both had in common? If the account remembers an upload that this device doesn't, nobody knows.
      const base = link.pending && arrived === link.n ? link.pending : arrived === link.seen ? link.base : 'lost';
      if (!base) joined.resets = there.resets;
      joined = merge(joined, there, base, p.now());
      const same = fingerprint(joined, p.now()) === fingerprint(there, p.now());
      const nothing = same && !link.pending && link.base && link.seen === arrived && fingerprint(link.base, p.now()) === fingerprint(there, p.now()) && fingerprint(s, p.now()) === fingerprint(joined, p.now());
      // If nothing changed, nothing is written to disk again.
      if (!nothing) note({ base: there, seen: arrived, pending: null, when: p.now() }, joined);
      if (same) return;
    }
    const n = Math.max(link.n, arrived) + 1;
    // It is noted down before sending: if the connection drops and it did arrive, the next round recognizes it.
    note({ n, pending: joined });
    if (await p.write(serializeAccount(joined, { ...account?.devices, [link.device]: n }), doc?.version ?? null)) {
      return void note({ base: joined, seen: n, pending: null, when: p.now() });
    }
  }
  throw new Notice(() => t.account.busy);
}
