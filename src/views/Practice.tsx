import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks';
import { course, findLesson, moduleOfQuestion, readyQuestion, useParts } from '../state/course.ts';
import { change, state, useStore } from '../state/store.ts';
import { t } from '../i18n/language.ts';
import * as game from '../core/game.ts';
import type { Answer, Question } from '../core/types.ts';
import { dueToday, forPractice, GENERAL, lessonOf, moduleProgress, nextStep } from '../core/progress.ts';
import { livesNow, untilNextLife } from '../core/lives.ts';
import { clock, dayOf } from '../core/time.ts';
import { Exercise, finalAnswer, isComplete, Solution } from '../components/Exercise.tsx';
import { Dialog, Icon, Lap, Rich, Title, Wait } from '../components/basics.tsx';
import { NotFound } from './NotFound.tsx';

/** The last result: it lives until the person leaves the screen. */
let summary: game.PracticeSummary | null = null;

function sessionName(id: string): string {
  if (id === 'review') return t.practice.leftReview;
  const l = findLesson(id);
  if (l) return t.practice.leftLesson(l.lesson.title);
  return id === GENERAL ? t.practice.leftGeneral : t.practice.leftExam(course.find((m) => m.id === id)?.title);
}

/** Something else was left halfway: the person decides whether to drop it. */
export function SomethingHalfway({ goOn }: { goOn: () => void }) {
  const s = state().session!;
  const href = s.type === 'review' ? '#/review' : s.type === 'exam' ? `#/exam/${s.id}` : `#/practice/${s.id}`;
  return (
    <div class="page">
      <Title tab={t.practice.halfway}>{t.practice.halfway}</Title>
      <p class="lead">{t.practice.left(sessionName(s.id), s.type === 'exam')}</p>
      <div class="actions">
        <a class="button" href={href}>
          {t.practice.resumeIt}
        </a>
        <button class="button quiet" onClick={goOn}>
          {t.practice.startThis}
        </button>
      </div>
    </div>
  );
}

function NoLives({ back }: { back: string }) {
  const s = useStore();
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const timer = setInterval(() => {
      setNow(Date.now());
      change((x) => {
        const l = livesNow(x.lives, Date.now());
        return l === x.lives ? x : { ...x, lives: l };
      });
    }, 1000);
    return () => clearInterval(timer);
  }, []);
  return (
    <div class="page">
      <Title tab={t.practice.noLives}>{t.practice.noLivesTitle}</Title>
      <p class="lead">{t.practice.nextLife(clock(untilNextLife(s.lives, now)))}</p>
      <p>{t.practice.earnLife(game.RIGHT_FOR_LIFE)}</p>
      <div class="actions">
        <a class="button" href="#/review">
          {t.practice.reviewForLife}
        </a>
        <a class="button quiet" href={back}>
          {t.practice.readAgain}
        </a>
      </div>
      <p class="note">{t.practice.withoutLives}</p>
    </div>
  );
}

interface Checked {
  q: Question;
  value: Answer;
  effect: game.Effect;
  seed: number;
}

/** The screen with the questions of a lesson or of the review. */
function Session({ exit, onFinish }: { exit: string; onFinish: () => void }) {
  const st = useStore();
  const s = st.session!;
  const [value, setValue] = useState<Answer | undefined>(undefined);
  const [done, setDone] = useState<Checked | null>(null);
  const [leaving, setLeaving] = useState(false);
  const panel = useRef<HTMLDivElement>(null);
  // Looked up again each time, so that it follows the language.
  const q = readyQuestion(done?.q.id ?? s.queue[0] ?? '');
  // When a missed question comes back, the options are in another order.
  const seed = done?.seed ?? s.seed + (s.missed.includes(q?.id ?? '') ? 1 : 0);
  const pct = ((s.total - s.queue.length) / s.total) * 100;

  // Before painting: people who are very fast with the keyboard must not find the focus in the old place.
  useLayoutEffect(() => {
    if (done) panel.current?.focus({ preventScroll: true });
    else {
      scrollTo(0, 0);
      document.querySelector<HTMLElement>('#prompt')?.focus({ preventScroll: true });
    }
  }, [done]);
  // It was closed right after the last answer: only the result is left to show.
  useEffect(() => {
    if (!done && !s.queue.length) onFinish();
  }, [done, s.queue.length]);
  if (!q) return null;

  const check = (ev: Event) => {
    ev.preventDefault();
    if (done) return goOn();
    if (!isComplete(q, value)) return;
    const r = finalAnswer(q, value, seed);
    let effect: game.Effect;
    change((x) => {
      const y = game.respond(x, q, r, Date.now());
      effect = y.effect;
      return y.state;
    });
    setDone({ q, value: r, effect: effect!, seed });
  };
  const goOn = () => {
    if (!s.queue.length) return onFinish();
    setValue(undefined);
    setDone(null);
  };
  const lives = st.settings.lives && s.type === 'lesson';
  if (lives && !done && st.lives.n === 0) return <NoLives back={`#/read/${s.id}`} />;
  const f = done?.effect;
  return (
    <form class="session" onSubmit={check}>
      <header class="session-header">
        <button type="button" class="round-button" aria-label={t.practice.exit} onClick={() => setLeaving(true)}>
          <Icon n="close" />
        </button>
        <div class="session-progress">
          <Lap pct={pct} width={56} />
          <span>
            {t.practice.progress(s.total - s.queue.length, s.total)}
            <span class="visually-hidden">{t.practice.progressDone}</span>
          </span>
        </div>
        {lives ? (
          <span class="lives">
            <Icon n="life" /> {st.lives.n}
            <span class="visually-hidden"> {t.app.lives(st.lives.n)}</span>
          </span>
        ) : (
          <span class="note">{s.type === 'review' ? t.practice.livesOff : ''}</span>
        )}
      </header>
      <h1 class="visually-hidden" tabIndex={-1}>
        {s.type === 'review' ? t.practice.review : t.practice.heading(findLesson(s.id)!.lesson.title)}
      </h1>
      <div class="session-body">
        <Exercise key={`${q.id}-${seed}`} q={q} seed={seed} value={done?.value ?? value} change={setValue} checked={done !== null} />
      </div>
      <div class={`session-footer ${f ? (f.right ? 'correct' : 'wrong') : ''}`}>
        {f && (
          <div class="feedback" ref={panel} tabIndex={-1}>
            <h2>
              <Icon n={f.right ? 'correct' : 'wrong'} />
              {f.right ? (f.almost ? t.practice.almost : t.practice.right) : t.practice.wrong}
              {f.points > 0 && <span class="points">+{f.points}</span>}
            </h2>
            {((!f.right && q.type !== 'choice') || f.almost) && <Solution q={q} />}
            <Rich as="p" html={q.explanation} />
            {!f.right && <p class="note">{t.practice.comesBack(f.lostLife)}</p>}
            {f.gainedLife && <p class="note">{t.practice.gainedLife}</p>}
          </div>
        )}
        <button class="button large" type="submit" aria-disabled={!done && !isComplete(q, value)}>
          {done ? t.practice.continue : t.practice.check}
        </button>
      </div>
      <Dialog open={leaving} title={t.practice.exitTitle} close={() => setLeaving(false)}>
        <p>{t.practice.exitText}</p>
        <div class="actions">
          <a class="button" href={exit}>
            {t.practice.exit}
          </a>
          <button type="button" class="button quiet" onClick={() => setLeaving(false)}>
            {t.practice.stay}
          </button>
        </div>
      </Dialog>
    </form>
  );
}

function closeSession(): void {
  change((x) => {
    const r = game.finishPractice(x, Date.now());
    summary = r.summary;
    return r.state;
  });
}
const newSeed = () => Math.floor(Math.random() * 1e9);

export function Practice({ id }: { id: string }) {
  const s = useStore();
  const found = findLesson(id);
  const loading = useParts(found ? [found.module.id] : []);
  const [, repaint] = useState(0);
  useEffect(() => () => void (summary = null), [id]);
  if (!found) return <NotFound />;
  const { module, lesson } = found;
  const basic = module.lessons[0];
  if (lesson.level === 'advanced' && !moduleProgress(s, module).opensAdvanced)
    return (
      <div class="page">
        <Title tab={lesson.title}>{t.practice.locked}</Title>
        <p class="lead">{t.practice.needs(basic.title)}</p>
        <a class="button" href={`#/read/${basic.id}`}>
          {t.read.toBasic}
        </a>
      </div>
    );
  if (loading !== 'ready') return <Wait loading={loading} what={t.loading.practice} />;
  const start = () => change((x) => game.startLesson(x, id, lesson.questions, newSeed()));
  if (summary?.id === id) return <Result r={summary} repeat={() => ((summary = null), start(), repaint((n) => n + 1))} />;
  // A session with questions that are no longer in the course can't be resumed.
  if (s.session?.id === id && s.session.queue.every((x) => readyQuestion(x))) return <Session exit={`#/m/${module.id}`} onFinish={() => (closeSession(), repaint((n) => n + 1))} />;
  if (s.session && s.session.id !== id) return <SomethingHalfway goOn={start} />;
  return <Start start={start} />;
}
function Start({ start }: { start: () => void }) {
  useEffect(start, []);
  return null;
}

function Result({ r, repeat }: { r: game.PracticeSummary; repeat: () => void }) {
  const s = useStore();
  const { lesson } = findLesson(r.id)!;
  const n = nextStep(s, course);
  const next =
    n.type === 'lesson'
      ? { href: `#/read/${lessonOf(n.module, n.level).id}`, text: t.practice.goOn(lessonOf(n.module, n.level).title) }
      : n.type === 'exam'
        ? { href: `#/exam/${n.module.id}`, text: t.practice.takeExam }
        : { href: '#/', text: t.practice.toTrack };
  const missed = r.total - r.firstTry;
  return (
    <div class="page result">
      <Lap pct={r.pct} width={180} />
      <Title tab={t.practice.finished}>{r.pct === 100 ? t.practice.cleanLap : t.practice.finished}</Title>
      <p class="lead">{t.practice.firstTry(r.firstTry, r.total, lesson.title)}</p>
      <p>
        {t.practice.earned(r.points, r.extra)}
        {missed > 0 && t.practice.missed(missed)}
      </p>
      <div class="actions">
        <a class="button" href={next.href}>
          {next.text}
        </a>
        <button class="button quiet" onClick={repeat}>
          {t.practice.again}
        </button>
      </div>
    </div>
  );
}

export function Review() {
  const s = useStore();
  const [free, setFree] = useState<string[] | null>(null);
  const [, repaint] = useState(0);
  const today = dayOf(Date.now());
  const due = dueToday(s, course, today);
  const open = s.session?.type === 'review' ? s.session : null;
  const ids = open ? open.queue : (free ?? due);
  const loading = useParts(ids.map(moduleOfQuestion).filter((m) => course.some((x) => x.id === m)));
  const [wanted, setWanted] = useState(false);
  useEffect(() => () => void (summary = null), []);

  const start = (list: string[]) => {
    setFree(null);
    setWanted(false);
    change((x) => game.startReview(x, list, newSeed()));
  };
  if (summary?.id === 'review') {
    const r = summary;
    return (
      <div class="page result">
        <Lap pct={r.pct} width={180} />
        <Title tab={t.practice.reviewFinished}>{t.practice.reviewFinished}</Title>
        <p class="lead">{t.practice.reviewFirstTry(r.firstTry, r.total, r.points)}</p>
        <p>{due.length ? t.practice.moreToday(due.length) : t.practice.doneToday}</p>
        <div class="actions">
          {due.length > 0 && (
            <button class="button" onClick={() => ((summary = null), start(due))}>
              {t.practice.anotherRound}
            </button>
          )}
          <a class={due.length ? 'button quiet' : 'button'} href="#/">
            {t.practice.toTrack}
          </a>
        </div>
      </div>
    );
  }
  if (open && loading === 'ready' && open.queue.every((x) => readyQuestion(x))) return <Session exit="#/" onFinish={() => (closeSession(), repaint((n) => n + 1))} />;
  if ((open || wanted) && loading !== 'ready') return <Wait loading={loading} what={t.loading.review} />;
  if (wanted && s.session) return <SomethingHalfway goOn={() => start(ids)} />;
  if (wanted) return <Start start={() => start(ids)} />;
  return <ReviewCover due={due} today={today} start={(l) => (setFree(l), setWanted(true))} />;
}

function ReviewCover({ due, today, start }: { due: string[]; today: number; start: (l: string[] | null) => void }) {
  const s = useStore();
  const answered = Object.keys(s.questions).length;
  const free = forPractice(s, course).slice(0, game.PER_REVIEW);
  const coming = Object.values(s.questions).filter((m) => m.box < 5 && m.due > today);
  const next = coming.length ? Math.min(...coming.map((m) => m.due)) - today : 0;
  return (
    <div class="page">
      <Title tab={t.practice.review}>{due.length ? t.practice.dueToday(due.length) : t.practice.review}</Title>
      {!answered ? (
        <>
          <p class="lead">{t.practice.nothingYet}</p>
          <a class="button" href="#/">
            {t.practice.pickLesson}
          </a>
        </>
      ) : (
        <>
          <p class="lead">{due.length ? t.practice.rounds(game.PER_REVIEW, s.settings.lives ? game.RIGHT_FOR_LIFE : 0) : t.practice.upToDate(next)}</p>
          <div class="actions">
            {due.length > 0 ? (
              <button class="button large" onClick={() => start(null)}>
                {t.practice.startReview}
              </button>
            ) : (
              <button class="button" onClick={() => start(free)}>
                {t.practice.hardest}
              </button>
            )}
          </div>
        </>
      )}
      <h2>{t.practice.how}</h2>
      <p>{t.practice.howText}</p>
    </div>
  );
}
