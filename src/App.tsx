import type { ComponentType } from 'preact';
import { useEffect, useState } from 'preact/hooks';
import { currentProblem, forgetProblem, state, useStore } from './state/store.ts';
import { changeLanguage, course } from './state/course.ts';
import { useRoute, type View } from './state/router.ts';
import { formatNumber, language, t } from './i18n/language.ts';
import { streak } from './core/progress.ts';
import { dayOf } from './core/time.ts';
import { livesNow } from './core/lives.ts';
import { dress, followSystem } from './platform/appearance.ts';
import { onNewVersion } from './platform/offline.ts';
import { Icon, Lap, Wait, type IconName } from './components/basics.tsx';
import { Home } from './views/Home.tsx';
import { Module } from './views/Module.tsx';
import { Read } from './views/Read.tsx';
import { NotFound } from './views/NotFound.tsx';

type Screen = ComponentType<{ id: string }>;
const atOnce: Partial<Record<View, Screen>> = { home: Home, m: Module, read: Read, nothing: NotFound };
// The rest is downloaded when it is opened.
const later: Partial<Record<View, () => Promise<Screen>>> = {
  practice: () => import('./views/Practice.tsx').then((m) => m.Practice),
  review: () => import('./views/Practice.tsx').then((m) => m.Review),
  exam: () => import('./views/Exam.tsx').then((m) => m.Exam),
  glossary: () => import('./views/Glossary.tsx').then((m) => m.Glossary),
  progress: () => import('./views/Progress.tsx').then((m) => m.Progress),
  settings: () => import('./views/Settings.tsx').then((m) => m.Settings),
  account: () => import('./views/Account.tsx').then((m) => m.Account),
  iphone: () => import('./views/Iphone.tsx').then((m) => m.Iphone),
  about: () => import('./views/About.tsx').then((m) => m.About),
};

function Content({ view, id }: { view: View; id: string }) {
  const [, repaint] = useState(0);
  const [failed, setFailed] = useState(false);
  const V = atOnce[view];
  useEffect(() => {
    if (V) return;
    let alive = true;
    setFailed(false);
    later[view]!().then(
      (c) => {
        atOnce[view] = c;
        if (alive) repaint((n) => n + 1);
      },
      () => alive && setFailed(true),
    );
    return () => void (alive = false);
  }, [view]);
  if (V) return <V key={`${view}/${id}`} id={id} />;
  return <Wait key={view} loading={failed ? 'failed' : 'loading'} what={t.loading.screen} />;
}

const MENU: { view: keyof typeof t.app.menu; href: string; icon: IconName }[] = [
  { view: 'home', href: '#/', icon: 'track' },
  { view: 'review', href: '#/review', icon: 'review' },
  { view: 'glossary', href: '#/glossary', icon: 'glossary' },
  { view: 'progress', href: '#/progress', icon: 'progress' },
  { view: 'settings', href: '#/settings', icon: 'settings' },
];

function Problem() {
  const p = currentProblem();
  if (!p) return null;
  return (
    <div class="strip" role="alert">
      <p>{t.app.problem[p]}</p>
      {p !== 'unsaved' && (
        <button class="link" onClick={forgetProblem}>
          {t.app.understood}
        </button>
      )}
    </div>
  );
}

function AccountCut() {
  return (
    <div class="strip" role="status">
      <p>{t.app.disconnected}</p>
      <a href="#/account">{t.app.signInAgain}</a>
    </div>
  );
}

function NewVersion() {
  const [use, setUse] = useState<(() => void) | null>(null);
  useEffect(() => onNewVersion((f) => setUse(() => f)), []);
  return use ? (
    <div class="strip" role="status">
      <p>{t.app.newVersion}</p>
      <button class="link" onClick={use}>
        {t.app.update}
      </button>
    </div>
  ) : null;
}

export function App() {
  const s = useStore();
  const { view, id } = useRoute();
  const [inSession, setInSession] = useState(false);
  const [, repaint] = useState(0);
  useEffect(() => dress(s.settings), [s.settings]);
  useEffect(() => followSystem(() => dress(state().settings)), []);
  // It also changes from another tab, or when the copy on the phone arrives.
  useEffect(() => {
    if (s.settings.language !== language) void changeLanguage(s.settings.language).then(() => repaint((n) => n + 1), console.error);
  }, [s.settings.language]);
  // During a practice or an exam the navigation goes away, so that nobody loses the focus (or the answer).
  const focused = (view === 'practice' || view === 'exam' || view === 'review') && s.session !== null && (view === 'review' ? s.session.type === 'review' : s.session.id === id);
  useEffect(() => setInSession(focused), [focused]);
  const days = streak(s, dayOf(Date.now()));
  const lives = livesNow(s.lives, Date.now()).n;
  const active = view === 'm' || view === 'read' ? 'home' : view === 'about' || view === 'account' || view === 'iphone' ? 'settings' : view;
  const single = view === 'home' && course.length === 1;
  return (
    <>
      <a class="skip" href="#content" onClick={(ev) => { ev.preventDefault(); document.getElementById('content')!.focus(); }}>
        {t.app.skip}
      </a>
      {!focused && (
        <header class="header">
          <a class="brand" href="#/" aria-label={t.app.brand}>
            <Lap pct={72} width={38} />
            EduLoop
          </a>
          <nav aria-label={t.app.navigation} class="menu">
            {MENU.map((m) => (
              <a key={m.view} href={m.href} aria-current={m.view === active ? 'page' : undefined}>
                <Icon n={m.icon} />
                <span>{t.app.menu[m.view]}</span>
              </a>
            ))}
          </nav>
          <ul class="counters">
            <li class="points-total">
              <strong>{formatNumber(s.points)}</strong> {t.app.points(s.points)}
            </li>
            {days > 0 && (
              <li>
                <Icon n="streak" size={18} />
                <strong>{days}</strong>
                <span class="visually-hidden">{t.app.streak(days)}</span>
              </li>
            )}
            {s.settings.lives && (
              <li class="lives">
                <Icon n="life" size={18} />
                <strong>{lives}</strong>
                <span class="visually-hidden">{t.app.lives(lives)}</span>
              </li>
            )}
          </ul>
        </header>
      )}
      <Problem />
      {!inSession && s.link?.refresh === '' && view !== 'account' && <AccountCut />}
      {!inSession && <NewVersion />}
      <main id="content" tabIndex={-1}>
        <Content view={single ? 'm' : view} id={single ? course[0]!.id : id} />
      </main>
    </>
  );
}
