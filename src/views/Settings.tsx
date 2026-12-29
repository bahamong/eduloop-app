import type { ComponentChildren } from 'preact';
import { useEffect, useRef, useState } from 'preact/hooks';
import { addProgress, change, exportFile, readFile, startOver, useStore } from '../state/store.ts';
import { changeLanguage, course } from '../state/course.ts';
import type { Settings as AllSettings, State } from '../core/state.ts';
import type { Language } from '../core/types.ts';
import { totalProgress } from '../core/progress.ts';
import { explain, Notice } from '../core/notice.ts';
import { LANGUAGES, language, percent, t } from '../i18n/language.ts';
import { handOver, shrinkPhoto } from '../platform/files.ts';
import { mode, native, platform } from '../platform/mode.ts';
import { scheduleReminder } from '../platform/reminder.ts';
import { install, isInstalled, isIphone, onCanInstall } from '../platform/install.ts';
import { Dialog, Title } from '../components/basics.tsx';
import { hasCloud } from '../cloud/config.ts';

const set = (a: Partial<AllSettings>) => change((s) => ({ ...s, settings: { ...s.settings, ...a } }));
const setProfile = (p: Partial<State['profile']>) => change((s) => ({ ...s, profile: { ...s.profile, ...p } }));

function Switch({ on, text, help, onSwitch }: { on: boolean; text: string; help: ComponentChildren; onSwitch: (v: boolean) => void }) {
  return (
    <label class="switch">
      <span>
        <strong>{text}</strong>
        <small>{help}</small>
      </span>
      <input type="checkbox" role="switch" checked={on} onChange={(e) => onSwitch(e.currentTarget.checked)} />
    </label>
  );
}

function Install() {
  const [can, setCan] = useState(false);
  useEffect(() => onCanInstall(setCan), []);
  if (mode !== 'web' || isInstalled()) return null;
  return (
    <section>
      <h2>{t.settings.install}</h2>
      {can ? (
        <>
          <p>{t.settings.installHelp}</p>
          <button class="button" onClick={() => void install()}>
            {t.settings.installButton}
          </button>
        </>
      ) : isIphone() ? (
        <>
          <p>{t.settings.installHelp}</p>
          <a class="button quiet" href="#/iphone">
            {t.settings.installIphone}
          </a>
        </>
      ) : (
        <p>{t.settings.installMenu}</p>
      )}
      <p class="note">
        {t.settings.apk((text) => (
          <a href="https://github.com/bahamong/eduloop-app/releases" target="_blank" rel="noreferrer">
            {text}
          </a>
        ))}
        {!isIphone() && <a href="#/iphone">{t.settings.toIphone}</a>}
      </p>
    </section>
  );
}

export function Settings() {
  const s = useStore();
  const a = s.settings;
  const [message, say] = useState('');
  const [file, setFile] = useState<State | null>(null);
  const [erasing, setErasing] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const photo = useRef<HTMLInputElement>(null);
  const attempt = (f: () => Promise<void>) => {
    say('');
    f().catch((x) => say(explain(x)));
  };
  const chooseLanguage = async (to: Language) => {
    await changeLanguage(to).catch((x) => {
      console.error(x);
      throw new Notice(() => t.errors.language);
    });
    set({ language });
    // The phone keeps the text of the reminder: it has to be written again.
    if (a.reminder) await scheduleReminder(a.reminder);
  };
  const setReminder = async (time: string) => {
    await scheduleReminder(time);
    set({ reminder: time });
  };
  const open = async (f: File) => {
    if (f.size > 2_000_000) throw new Notice(() => t.errors.fileTooBig);
    setFile(readFile(await f.text()));
  };
  const summary = (x: State) => t.settings.summary(totalProgress(x, course).done, x.points);
  return (
    <div class="page settings">
      <Title tab={t.settings.title}>{t.settings.title}</Title>
      <p class="message" role="alert">
        {message}
      </p>
      <section>
        <h2 id="language">{t.settings.language}</h2>
        <fieldset class="segments" aria-labelledby="language" aria-describedby="language-help">
          {(Object.keys(LANGUAGES) as Language[]).map((l) => (
            <label key={l}>
              <input type="radio" name="language" checked={language === l} onChange={() => attempt(() => chooseLanguage(l))} />
              <span lang={l}>{LANGUAGES[l]}</span>
            </label>
          ))}
        </fieldset>
        <p class="note" id="language-help">
          {t.settings.languageHelp}
        </p>
      </section>
      <section>
        <h2>{t.settings.look}</h2>
        <fieldset class="segments">
          <legend>{t.settings.theme}</legend>
          {(['auto', 'light', 'dark'] as const).map((x) => (
            <label key={x}>
              <input type="radio" name="theme" checked={a.theme === x} onChange={() => set({ theme: x })} />
              <span>{t.settings.themes[x]}</span>
            </label>
          ))}
        </fieldset>
        <label class="range">
          <span>
            {t.settings.size} <output>{percent(a.scale)}</output>
          </span>
          <input type="range" min={90} max={150} step={10} value={a.scale} onChange={(x) => set({ scale: Number(x.currentTarget.value) })} />
        </label>
        <Switch on={a.contrast} text={t.settings.contrast} help={t.settings.contrastHelp} onSwitch={(v) => set({ contrast: v })} />
        <Switch on={a.dyslexia} text={t.settings.dyslexia} help={t.settings.dyslexiaHelp} onSwitch={(v) => set({ dyslexia: v })} />
      </section>
      <section>
        <h2>{t.settings.play}</h2>
        <Switch on={a.lives} text={t.settings.lives} help={t.settings.livesHelp} onSwitch={(v) => set({ lives: v })} />
        {native && (
          <div class="reminder">
            <Switch on={a.reminder !== ''} text={t.settings.reminder} help={t.settings.reminderHelp(platform === 'android')} onSwitch={(v) => attempt(() => setReminder(v ? '19:00' : ''))} />
            {a.reminder && (
              <label>
                {t.settings.time}{' '}
                <input
                  type="time"
                  value={a.reminder}
                  onChange={(x) => {
                    const time = x.currentTarget.value;
                    if (time) attempt(() => setReminder(time));
                  }}
                />
              </label>
            )}
          </div>
        )}
      </section>
      {hasCloud && (
        <section>
          <h2>{t.settings.account}</h2>
          <p>{s.link ? t.settings.synced(s.link.email) : t.settings.accountHelp}</p>
          <a class="button quiet" href="#/account">
            {s.link ? t.settings.seeAccount : t.settings.openAccount}
          </a>
        </section>
      )}
      {mode !== 'lms' && (
        <>
          <section>
            <h2>{t.settings.who}</h2>
            <div class="profile">
              {s.profile.photo ? <img src={s.profile.photo} alt={t.settings.photo} width={72} height={72} /> : <span class="no-photo" aria-hidden="true">{s.profile.name.trim()[0]?.toUpperCase() ?? ''}</span>}
              <div>
                <label>
                  <span>{t.settings.name}</span>
                  <input type="text" maxLength={40} autocomplete="given-name" value={s.profile.name} onInput={(x) => setProfile({ name: x.currentTarget.value })} />
                </label>
                <div class="actions">
                  <button class="button quiet" onClick={() => photo.current!.click()}>
                    {s.profile.photo ? t.settings.changePhoto : t.settings.addPhoto}
                  </button>
                  {s.profile.photo && (
                    <button class="button quiet" onClick={() => setProfile({ photo: '' })}>
                      {t.settings.removePhoto}
                    </button>
                  )}
                </div>
              </div>
            </div>
            <input
              ref={photo}
              type="file"
              accept="image/*"
              hidden
              onChange={(x) => {
                const f = x.currentTarget.files?.[0];
                x.currentTarget.value = '';
                if (f) attempt(async () => void setProfile({ photo: await shrinkPhoto(f) }));
              }}
            />
          </section>
          <section>
            <h2>{t.settings.progress}</h2>
            <p>{s.link ? t.settings.progressSynced : t.settings.progressLocal(hasCloud)}</p>
            <div class="actions">
              <button class="button" onClick={() => attempt(() => handOver(t.settings.fileName(new Date().toLocaleDateString('en-CA')), exportFile()))}>
                {t.settings.save}
              </button>
              <button class="button quiet" onClick={() => input.current!.click()}>
                {t.settings.open}
              </button>
              <button class="button danger" onClick={() => setErasing(true)}>
                {t.settings.startOver}
              </button>
            </div>
            <input
              ref={input}
              type="file"
              accept=".json,application/json"
              hidden
              onChange={(x) => {
                const f = x.currentTarget.files?.[0];
                x.currentTarget.value = '';
                if (f) attempt(() => open(f));
              }}
            />
          </section>
        </>
      )}
      <Install />
      <p>
        <a href="#/about">{t.settings.about}</a>
      </p>
      <Dialog open={file !== null} title={t.settings.adding.title} close={() => setFile(null)}>
        {file && (
          <>
            <p>{t.settings.adding.text(summary(file))}</p>
            <div class="actions">
              <button
                class="button"
                onClick={() => {
                  addProgress(file);
                  setFile(null);
                  say(t.settings.adding.done);
                }}
              >
                {t.settings.adding.confirm}
              </button>
              <button class="button quiet" onClick={() => setFile(null)}>
                {t.settings.adding.cancel}
              </button>
            </div>
          </>
        )}
      </Dialog>
      <Dialog open={erasing} title={t.settings.erasing.title(s.link !== null)} close={() => setErasing(false)}>
        <p>{t.settings.erasing.text(summary(s), s.link !== null)}</p>
        <div class="actions">
          <button
            class="button danger"
            onClick={() => {
              startOver();
              setErasing(false);
              say(t.settings.erasing.done);
            }}
          >
            {t.settings.erasing.confirm}
          </button>
          <button class="button quiet" onClick={() => setErasing(false)}>
            {t.settings.erasing.keep}
          </button>
        </div>
      </Dialog>
    </div>
  );
}
