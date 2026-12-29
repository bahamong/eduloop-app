import { useEffect, useLayoutEffect, useState } from 'preact/hooks';
import { course, findModule, moduleOfQuestion, readyQuestion, useParts } from '../state/course.ts';
import { change, useStore } from '../state/store.ts';
import { t } from '../i18n/language.ts';
import * as game from '../core/game.ts';
import { GENERAL, isDone, moduleProgress, opensGeneral, PASS_MARK } from '../core/progress.ts';
import { Exercise, isComplete, Solution } from '../components/Exercise.tsx';
import { Dialog, Icon, Lap, Rich, Title, Wait } from '../components/basics.tsx';
import { SomethingHalfway } from './Practice.tsx';
import { NotFound } from './NotFound.tsx';
import type { Answer, Question } from '../core/types.ts';

let summary: game.ExamSummary | null = null;

export function Exam({ id }: { id: string }) {
  const st = useStore();
  const m = findModule(id);
  const general = id === GENERAL && course.length > 1;
  const s = st.session;
  const mine = s?.type === 'exam' && s.id === id ? s : null;
  const loading = useParts(mine ? mine.queue.map(moduleOfQuestion).filter((x) => findModule(x)) : general ? course.map((x) => x.id) : m ? [m.id] : []);
  const [wanted, setWanted] = useState(false);
  const [, repaint] = useState(0);
  useEffect(() => () => void (summary = null), [id]);
  if (!m && !general) return <NotFound />;
  const name = general ? t.exam.general : t.exam.of(m!.title);
  const open = general ? opensGeneral(st, course) : moduleProgress(st, m!).opensExam;
  const back = general ? '#/' : `#/m/${id}`;
  if (!open) {
    const left = general ? course.filter((x) => !isDone(st, x.lessons[0].id)) : [];
    return (
      <div class="page">
        <Title tab={name}>{name}</Title>
        <p class="lead">{general ? t.exam.generalLocked(left.length) : t.exam.locked}</p>
        {general && (
          <ul class="goals">
            {left.map((x) => (
              <li key={x.id}>
                <a href={`#/read/${x.lessons[0].id}`}>{x.lessons[0].title}</a>
              </li>
            ))}
          </ul>
        )}
        <a class="button" href={back}>
          {general ? t.exam.toTrack : t.exam.toModule}
        </a>
      </div>
    );
  }
  if (summary?.id === id) return <Result r={summary} name={name} back={back} again={() => ((summary = null), setWanted(false), repaint((n) => n + 1))} />;
  const start = () => change((x) => game.startExam(x, id, course, Math.floor(Math.random() * 1e9)));
  if (mine || wanted) {
    if (loading !== 'ready') return <Wait loading={loading} what={t.loading.exam} />;
    if (mine && mine.queue.every((x) => readyQuestion(x)))
      return (
        <Sheet
          name={name}
          handIn={() => {
            change((x) => {
              const r = game.finishExam(x, mine.queue.map((i) => readyQuestion(i)!), Date.now());
              summary = r.summary;
              return r.state;
            });
            repaint((n) => n + 1);
          }}
          exit={back}
        />
      );
    if (s && !mine) return <SomethingHalfway goOn={start} />;
  }
  const before = st.exams[id];
  return (
    <div class="page">
      <Title tab={name}>{name}</Title>
      <p class="lead">{t.exam.about(general, PASS_MARK)}</p>
      <ul class="goals">
        {t.exam.rules.map((r) => (
          <li key={r}>{r}</li>
        ))}
      </ul>
      {before && <p>{t.exam.soFar(before.attempts, before.best)}</p>}
      <button class="button large" onClick={() => (s ? setWanted(true) : start())}>
        {t.exam.start}
      </button>
    </div>
  );
}

function Sheet({ name, handIn, exit }: { name: string; handIn: () => void; exit: string }) {
  const s = useStore().session!;
  const q = readyQuestion(s.queue[s.pos]!)!;
  const [asking, ask] = useState<'' | 'hand-in' | 'exit'>('');
  const answered = (id: string) => s.answers[id] !== undefined && isComplete(readyQuestion(id)!, s.answers[id]);
  const blanks = s.queue.filter((x) => !answered(x)).length;
  const last = s.pos === s.total - 1;
  const move = (n: number) => change((x) => game.goToQuestion(x, n));
  useLayoutEffect(() => {
    scrollTo(0, 0);
    document.querySelector<HTMLElement>('#prompt')?.focus({ preventScroll: true });
  }, [s.pos]);
  const tab = t.exam.tab(s.pos + 1, name);
  useLayoutEffect(() => void (document.title = tab), [tab]);
  const answer = (r: Answer | undefined) => change((x) => game.noteExamAnswer(x, q.id, r));
  return (
    <form
      class="session"
      onSubmit={(ev) => {
        ev.preventDefault();
        if (last) ask('hand-in');
        else move(s.pos + 1);
      }}
    >
      <header class="session-header">
        <button type="button" class="round-button" aria-label={t.exam.exit} onClick={() => ask('exit')}>
          <Icon n="close" />
        </button>
        <h1 tabIndex={-1}>{name}</h1>
        <button type="button" class="link" onClick={() => ask('hand-in')}>
          {t.exam.handIn}
        </button>
      </header>
      <nav class="questions" aria-label={t.exam.questions}>
        {s.queue.map((x, i) => (
          <button type="button" key={x} class={answered(x) ? 'answered' : ''} aria-current={i === s.pos ? 'step' : undefined} aria-label={t.exam.question(i + 1, answered(x))} onClick={() => move(i)}>
            {i + 1}
          </button>
        ))}
      </nav>
      <div class="session-body">
        <Exercise key={q.id} q={q} seed={s.seed} value={s.answers[q.id]} change={answer} checked={false} />
        {q.type === 'order' && s.answers[q.id] === undefined && <p class="note">{t.exam.moveOne}</p>}
      </div>
      <div class="session-footer two">
        <button type="button" class="button quiet" disabled={s.pos === 0} onClick={() => move(s.pos - 1)}>
          {t.exam.previous}
        </button>
        <button type="submit" class="button">
          {last ? t.exam.handIn : t.exam.next}
        </button>
      </div>
      <Dialog open={asking === 'hand-in'} title={blanks ? t.exam.missing(blanks) : t.exam.handInTitle} close={() => ask('')}>
        <p>{blanks ? t.exam.missingText : t.exam.readyText}</p>
        <div class="actions">
          <button type="button" class={blanks ? 'button quiet' : 'button'} onClick={handIn}>
            {blanks ? t.exam.handInAnyway : t.exam.handIn}
          </button>
          <button
            type="button"
            class={blanks ? 'button' : 'button quiet'}
            onClick={() => {
              ask('');
              if (blanks) move(s.queue.findIndex((x) => !answered(x)));
            }}
          >
            {blanks ? t.exam.toMissing : t.exam.checkFirst}
          </button>
        </div>
      </Dialog>
      <Dialog open={asking === 'exit'} title={t.exam.exitTitle} close={() => ask('')}>
        <p>{t.exam.exitText}</p>
        <div class="actions">
          <a class="button" href={exit}>
            {t.exam.exit}
          </a>
          <button type="button" class="button quiet" onClick={() => ask('')}>
            {t.exam.stay}
          </button>
        </div>
      </Dialog>
    </form>
  );
}

function Correction({ q, right, answer, n }: { q: Question; right: boolean; answer: Answer | undefined; n: number }) {
  const yours =
    answer === undefined ? t.exam.blank : q.type === 'choice' ? t.exam.youAnswered(q.options[answer as number]!) : typeof answer === 'string' ? t.exam.youAnswered(answer.replace(/[<&]/g, (c) => (c === '<' ? '&lt;' : '&amp;'))) : '';
  return (
    <li>
      <details class={right ? 'correct' : 'wrong'} open={!right}>
        <summary>
          <Icon n={right ? 'correct' : 'wrong'} />
          <span>
            <span class="visually-hidden">{right ? t.exam.right : t.exam.wrong}</span>
            {n}. <Rich html={q.prompt} />
          </span>
        </summary>
        {!right && yours && <Rich as="p" html={yours} />}
        <Solution q={q} />
        <Rich as="p" html={q.explanation} />
      </details>
    </li>
  );
}

function Result({ r, name, back, again }: { r: game.ExamSummary; name: string; back: string; again: () => void }) {
  const result = r.passed ? t.exam.passed(r.pct) : t.exam.failed(r.pct);
  return (
    <div class="page result">
      <Lap pct={r.pct} width={180} />
      <Title tab={result}>{result}</Title>
      <p class="lead">
        {t.exam.score(name, r.right, r.total)}
        {r.passed ? (r.points ? t.exam.earned(r.points) : '') : t.exam.tryAgain(PASS_MARK)}
      </p>
      <div class="actions">
        <a class="button" href={r.passed ? '#/' : back}>
          {r.passed ? t.exam.toTrack : t.exam.toLessons}
        </a>
        <button class="button quiet" onClick={again}>
          {t.exam.again}
        </button>
      </div>
      <h2>{t.exam.mistakes(r.total - r.right)}</h2>
      <ol class="corrections">
        {r.detail.map((d, i) => (
          <Correction key={d.id} n={i + 1} q={readyQuestion(d.id)!} right={d.right} answer={d.answer} />
        ))}
      </ol>
    </div>
  );
}
