import type { TargetedEvent } from 'preact';
import { useEffect, useRef, useState } from 'preact/hooks';
import { useStore } from '../state/store.ts';
import { course } from '../state/course.ts';
import { formatMoment, t } from '../i18n/language.ts';
import { totalProgress } from '../core/progress.ts';
import { explain, Notice } from '../core/notice.ts';
import { hasCloud } from '../cloud/config.ts';
import { connect, deleteAccount, enter, leave, sendLink, sync, useCloud } from '../cloud/cloud.ts';
import { needsUpload } from '../cloud/round.ts';
import { NoNetwork } from '../cloud/service.ts';
import { Dialog, Title } from '../components/basics.tsx';
import { NotFound } from './NotFound.tsx';

const SHORTEST_PASSWORD = 8;
const tell = (x: unknown) => (x instanceof NoNetwork ? t.account.noNetwork : explain(x));

function Password({ isNew, value, onType }: { isNew: boolean; value: string; onType: (text: string) => void }) {
  const [visible, setVisible] = useState(false);
  return (
    <div class="field">
      <label for="password">
        {t.account.password}
        {isNew && <small> {t.account.passwordRule}</small>}
      </label>
      <span class="with-button">
        <input id="password" type={(visible ? 'text' : 'password') as 'password'} required autocomplete={isNew ? 'new-password' : 'current-password'} autocapitalize="none" spellcheck={false} value={value} onInput={(x) => onType(x.currentTarget.value)} />
        <button type="button" class="link" aria-pressed={visible} onClick={() => setVisible(!visible)}>
          {visible ? t.account.hide : t.account.show}
        </button>
      </span>
    </div>
  );
}

/** Sign in or create an account. With `fixed`, sign in again to the same one. */
function Form({ fixed = '' }: { fixed?: string }) {
  const s = useStore();
  const [isNew, setIsNew] = useState(false);
  const [email, setEmail] = useState(fixed);
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [done, setDone] = useState('');
  const field = useRef<HTMLInputElement>(null);
  const attempt = async (f: () => Promise<void>) => {
    if (busy) return;
    setError('');
    setDone('');
    setBusy(true);
    try {
      await f();
    } catch (x) {
      setError(tell(x));
    }
    setBusy(false);
  };
  const submit = (ev: TargetedEvent<HTMLFormElement>) => {
    ev.preventDefault();
    void attempt(async () => {
      const e = email.trim();
      if (!/^\S+@\S+\.\S+$/.test(e)) throw (field.current?.focus(), new Notice(() => t.account.badEmail));
      if (isNew && password.length < SHORTEST_PASSWORD) throw (document.getElementById('password')!.focus(), new Notice(() => t.account.shortPassword));
      if (!password) throw (document.getElementById('password')!.focus(), new Notice(() => t.account.noPassword));
      await enter(e, password, isNew);
    });
  };
  const forgot = () =>
    void attempt(async () => {
      const e = email.trim();
      if (!e) throw (field.current?.focus(), new Notice(() => t.account.noEmail));
      await sendLink(e);
      setDone(t.account.linkSent(e));
    });
  const steps = totalProgress(s, course).done;
  return (
    <form class="account" onSubmit={submit} noValidate>
      {!fixed && (
        <fieldset class="segments">
          <legend class="visually-hidden">{t.account.choice}</legend>
          {[false, true].map((n) => (
            <label key={String(n)}>
              <input type="radio" name="mode" checked={isNew === n} onChange={() => (setIsNew(n), setError(''), setDone(''))} />
              <span>{n ? t.account.create : t.account.signIn}</span>
            </label>
          ))}
        </fieldset>
      )}
      <div class="field">
        <label for="email">{t.account.email}</label>
        <input id="email" ref={field} type="email" required readOnly={fixed !== ''} autocomplete="username" autocapitalize="none" spellcheck={false} value={email} onInput={(x) => setEmail(x.currentTarget.value)} />
      </div>
      <Password isNew={isNew} value={password} onType={setPassword} />
      <p class="message" role="alert">
        {error}
      </p>
      <p class="message" role="status">
        {done}
      </p>
      {!fixed && (s.points > 0 || steps > 0) && <p class="note">{t.account.joins(steps, s.points)}</p>}
      <div class="actions">
        <button class="button" type="submit" aria-disabled={busy}>
          {busy ? t.account.wait : isNew ? t.account.create : t.account.signIn}
        </button>
        {!isNew && (
          <button class="link" type="button" onClick={forgot}>
            {t.account.forgot}
          </button>
        )}
      </div>
      {isNew && <p class="note">{t.account.creating}</p>}
    </form>
  );
}

function SyncStatus() {
  const s = useStore();
  const { phase, notice, last } = useCloud();
  const pending = needsUpload(s, Date.now());
  const when = Math.max(last, s.link?.when ?? 0);
  const text =
    phase === 'working'
      ? t.account.sync.working
      : phase === 'offline'
        ? pending
          ? t.account.sync.offlinePending
          : t.account.sync.offline
        : phase === 'failed'
          ? notice?.text()
          : pending
            ? t.account.sync.pending
            : t.account.sync.done;
  return (
    <p class={`sync-status ${phase === 'failed' || phase === 'offline' ? 'pending' : ''}`} role="status">
      <strong>{text}</strong>
      {when > 0 && phase !== 'working' && <small>{t.account.sync.last(formatMoment(when))}</small>}
    </p>
  );
}

export function Account() {
  const s = useStore();
  const { phase } = useCloud();
  const [leaving, setLeaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [said, say] = useState('');
  const inside = s.link !== null;
  const cut = s.link?.refresh === '';
  useEffect(() => connect(), []);
  useEffect(() => {
    if (inside) say('');
  }, [inside]);
  if (!hasCloud) return <NotFound />;
  const risky = needsUpload(s, Date.now()) || cut;
  const signOut = (remove: boolean) => {
    setLeaving(false);
    leave(remove);
    say(remove ? t.account.leaving.removed : t.account.leaving.kept);
  };
  const erase = async (ev: Event) => {
    ev.preventDefault();
    if (busy) return;
    setError('');
    setBusy(true);
    try {
      await deleteAccount(password);
      setDeleting(false);
      say(t.account.deleting.done);
    } catch (x) {
      setError(tell(x));
    }
    setPassword('');
    setBusy(false);
  };
  return (
    <div class="page settings">
      <Title tab={t.account.title}>{t.account.title}</Title>
      <p class="message" role="status">
        {said}
      </p>
      {!s.link ? (
        <>
          <p class="lead">{t.account.intro}</p>
          <Form />
        </>
      ) : cut ? (
        <>
          <p class="lead">{t.account.cut}</p>
          <Form fixed={s.link.email} />
          <section>
            <button class="button quiet" onClick={() => setLeaving(true)}>
              {t.account.stopUsing}
            </button>
          </section>
        </>
      ) : (
        <>
          <p class="lead">{t.account.signedInAs(s.link.email)}</p>
          <SyncStatus />
          <button class="button" aria-disabled={phase === 'working'} onClick={() => void sync()}>
            {t.account.sync.now}
          </button>
          <p class="note">{t.account.sync.what}</p>
          <section>
            <h2>{t.account.leave}</h2>
            <div class="actions">
              <button class="button quiet" onClick={() => setLeaving(true)}>
                {t.account.signOut}
              </button>
              <button class="button danger" onClick={() => (setError(''), setDeleting(true))}>
                {t.account.delete}
              </button>
            </div>
          </section>
        </>
      )}
      <Dialog open={leaving} title={t.account.leaving.title} close={() => setLeaving(false)}>
        <p>{risky ? t.account.leaving.risk : t.account.leaving.safe}</p>
        <div class="actions">
          <button class={`button ${risky ? 'danger' : ''}`} onClick={() => signOut(true)}>
            {t.account.leaving.remove}
          </button>
          <button class="button quiet" onClick={() => signOut(false)}>
            {t.account.leaving.keep}
          </button>
          <button class="button quiet" onClick={() => setLeaving(false)}>
            {t.account.leaving.cancel}
          </button>
        </div>
      </Dialog>
      <Dialog open={deleting} title={t.account.deleting.title} close={() => setDeleting(false)}>
        {deleting && (
          <form class="account" onSubmit={erase} noValidate>
            <p>{t.account.deleting.text}</p>
            <input type="text" hidden autocomplete="username" readOnly value={s.link?.email} />
            <Password isNew={false} value={password} onType={setPassword} />
            <p class="message" role="alert">
              {error}
            </p>
            <div class="actions">
              <button class="button danger" type="submit" aria-disabled={busy}>
                {busy ? t.account.deleting.working : t.account.delete}
              </button>
              <button class="button quiet" type="button" onClick={() => setDeleting(false)}>
                {t.account.deleting.keep}
              </button>
            </div>
          </form>
        )}
      </Dialog>
    </div>
  );
}
