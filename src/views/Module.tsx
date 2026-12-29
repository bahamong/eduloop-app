import { course, findModule } from '../state/course.ts';
import { useStore } from '../state/store.ts';
import { t } from '../i18n/language.ts';
import { moduleProgress, PASS_MARK } from '../core/progress.ts';
import { Icon, Lap, Title } from '../components/basics.tsx';
import { NotFound } from './NotFound.tsx';

export function Module({ id }: { id: string }) {
  const s = useStore();
  const m = findModule(id);
  if (!m) return <NotFound />;
  const p = moduleProgress(s, m);
  const exam = s.exams[m.id];
  const next = course[m.number];
  const halfway = s.session && s.session.type !== 'review' ? s.session.id : '';
  return (
    <div class="page">
      <header class="module-header">
        <span class={`bib huge ${p.exam ? 'passed' : p.steps ? 'started' : 'new'}`} aria-hidden="true">
          {m.number}
        </span>
        <div>
          <Title tab={m.title}>{m.title}</Title>
          <p class="lead">{m.description}</p>
        </div>
      </header>
      <h2>{t.module.goals}</h2>
      <ul class="goals">
        {m.goals.map((g) => (
          <li key={g}>{g}</li>
        ))}
      </ul>
      <h2 class="with-lap">
        {t.module.route} <Lap pct={(p.steps / 3) * 100} label={t.module.stepsDone(p.steps)} />
      </h2>
      <ol class="route">
        {m.lessons.map((l, i) => {
          const done = i ? p.advanced : p.basic;
          const opens = i === 0 || p.opensAdvanced;
          return (
            <li key={l.id} class={done ? 'done' : opens ? '' : 'locked'}>
              <div>
                <h3>{l.title}</h3>
                <p>{l.summary}</p>
                <p class="detail">
                  {t.module.about(l.level, l.minutes, l.questions.length)}
                  {done && t.module.best(s.lessons[l.id]!.best)}
                </p>
              </div>
              {opens ? (
                <div class="actions">
                  <a class={done ? 'button quiet' : 'button'} href={`#/read/${l.id}`}>
                    {done ? t.module.readAgain : t.module.read}
                  </a>
                  {(done || halfway === l.id || (s.lessons[l.id]?.read ?? 0) > 0) && (
                    <a class={done && halfway !== l.id ? 'button quiet' : 'button'} href={`#/practice/${l.id}`}>
                      {halfway === l.id ? t.module.resumePractice : t.module.practice}
                    </a>
                  )}
                </div>
              ) : (
                <p class="lock">
                  <Icon n="lock" size={18} /> {t.module.locked}
                </p>
              )}
            </li>
          );
        })}
        <li class={p.exam ? 'done' : p.opensExam ? '' : 'locked'}>
          <div>
            <h3>{t.module.exam}</h3>
            <p>{t.module.examAbout}</p>
            <p class="detail">
              {t.module.passMark(PASS_MARK)}
              {exam && t.module.bestExam(exam.best, exam.attempts)}
            </p>
          </div>
          {p.opensExam ? (
            <div class="actions">
              <a class={p.exam && halfway !== m.id ? 'button quiet' : 'button'} href={`#/exam/${m.id}`}>
                {halfway === m.id ? t.module.resumeExam : exam ? t.module.takeAgain : t.module.takeExam}
              </a>
            </div>
          ) : (
            <p class="lock">
              <Icon n="lock" size={18} /> {t.module.examLocked}
            </p>
          )}
        </li>
      </ol>
      {course.length > 1 && (
        <nav class="footer-nav" aria-label={t.module.others}>
          <a href="#/">{t.module.wholeTrack}</a>
          {next && <a href={`#/m/${next.id}`}>{t.module.next(next.title)}</a>}
        </nav>
      )}
    </div>
  );
}
