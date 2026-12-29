import { course, findLesson, findModule } from '../state/course.ts';
import { useStore } from '../state/store.ts';
import { t } from '../i18n/language.ts';
import { hasCloud } from '../cloud/config.ts';
import { dayOf } from '../core/time.ts';
import { mode } from '../platform/mode.ts';
import { isInstalled, isIphone } from '../platform/install.ts';
import { dueToday, GENERAL, hasPassed, lessonOf, moduleProgress, nextStep, opensGeneral, totalProgress } from '../core/progress.ts';
import type { State } from '../core/state.ts';
import type { ModuleIndex } from '../core/types.ts';
import { Track } from '../components/Track.tsx';
import { Icon, Title } from '../components/basics.tsx';

interface Step {
  lead: string;
  title: string;
  button: string;
  href: string;
  module: string;
}

function whatIsNext(s: State): Step {
  const next = nextStep(s, course);
  switch (next.type) {
    case 'resume': {
      const { type, id, queue, total, pos } = s.session!;
      const l = findLesson(id);
      return {
        lead: t.home.halfway(type === 'exam' ? total - pos : queue.length),
        title: type === 'review' ? t.home.yourReview : (l?.lesson.title ?? t.home.exam(findModule(id)?.title)),
        button: t.home.resume,
        href: type === 'review' ? '#/review' : `#/${type === 'exam' ? 'exam' : 'practice'}/${id}`,
        module: l?.module.id ?? id,
      };
    }
    case 'lesson': {
      const l = lessonOf(next.module, next.level);
      const read = (s.lessons[l.id]?.read ?? 0) > 0;
      return {
        lead: t.home.level(next.module.number, next.level),
        title: l.title,
        button: read ? t.home.practice : t.home.read,
        href: `#/${read ? 'practice' : 'read'}/${l.id}`,
        module: next.module.id,
      };
    }
    case 'exam':
      return { lead: t.home.examReady(next.module.number), title: t.home.exam(next.module.title), button: t.home.takeExam, href: `#/exam/${next.module.id}`, module: next.module.id };
    case 'general':
      return { lead: t.home.allDone, title: t.home.general, button: t.home.cross, href: `#/exam/${GENERAL}`, module: GENERAL };
    case 'end':
      return { lead: t.home.fullLap, title: t.home.keepIt, button: t.home.toReview, href: '#/review', module: '' };
  }
}

function Row({ s, m }: { s: State; m: ModuleIndex }) {
  const p = moduleProgress(s, m);
  const [basic, advanced] = m.lessons;
  const steps = [
    { name: t.home.basic, detail: t.home.minutes(basic.minutes), done: p.basic, opens: true, href: `#/read/${basic.id}`, needs: '' },
    { name: t.home.advanced, detail: t.home.minutes(advanced.minutes), done: p.advanced, opens: p.opensAdvanced, href: `#/read/${advanced.id}`, needs: t.home.needsBasic },
    { name: t.home.examStep, detail: t.home.tenQuestions, done: p.exam, opens: p.opensExam, href: `#/exam/${m.id}`, needs: t.home.needsLessons },
  ];
  return (
    <li class="row">
      <span class={`bib flat ${p.exam ? 'passed' : p.steps ? 'started' : 'new'}`} aria-hidden="true">
        {m.number}
      </span>
      <div class="row-text">
        <h3>
          <a href={`#/m/${m.id}`}>{m.title}</a>
        </h3>
        <p>{m.description}</p>
      </div>
      <ul class="steps">
        {steps.map((x) => (
          <li key={x.href} class={x.done ? 'done' : x.opens ? 'open' : 'locked'}>
            {x.opens ? (
              <a href={x.href}>
                {x.done && <Icon n="correct" size={16} />}
                {x.name}
                <span class="visually-hidden">{t.home.stepOf(m.title, x.done)} </span>
                <small>{x.detail}</small>
              </a>
            ) : (
              <span>
                <Icon n="lock" size={16} />
                {x.name}
                <span class="visually-hidden">{t.home.lockedBecause(x.needs)}</span>
              </span>
            )}
          </li>
        ))}
      </ul>
    </li>
  );
}

export function Home() {
  const s = useStore();
  const isNew = !Object.keys(s.lessons).length && !s.session;
  const step = whatIsNext(s);
  const total = totalProgress(s, course);
  const due = dueToday(s, course, dayOf(Date.now())).length;
  const open = opensGeneral(s, course);
  const passed = hasPassed(s, GENERAL);
  return (
    <>
      <section class="velodrome">
        <div class="track">
          <Track s={s} modules={course} current={step.module} />
          <div class="center">
            {isNew ? (
              <>
                <Title tab="">{t.home.heading}</Title>
                <p>
                  {t.home.intro} {s.link ? t.home.inAccount : t.home.noAccount}
                </p>
                <a class="button large" href={step.href}>
                  {t.home.start}
                </a>
                {hasCloud && !s.link && <a href="#/account">{t.home.haveAccount}</a>}
              </>
            ) : (
              <>
                <p class="center-lead">{step.lead}</p>
                <Title tab="">{step.title}</Title>
                <a class="button large" href={step.href}>
                  {step.button}
                </a>
                <p class="center-total">{t.home.total(total.done, total.total)}</p>
              </>
            )}
          </div>
        </div>
      </section>
      <div class="page wide">
        {due > 0 && (
          <p class="banner">
            <span>{t.home.due(due)}</span>
            <a href="#/review">{t.home.reviewNow}</a>
          </p>
        )}
        {mode === 'web' && isIphone() && !isInstalled() && (
          <p class="banner">
            <span>{t.home.iphone}</span>
            <a href="#/iphone">{t.home.iphoneHow}</a>
          </p>
        )}
        <h2>{t.home.modules}</h2>
        <p class="lead">{t.home.modulesIntro}</p>
        <ol class="rows">
          {course.map((m) => (
            <Row key={m.id} s={s} m={m} />
          ))}
          <li class="row">
            <span class={`bib flat finish-row ${passed ? 'passed' : ''}`} aria-hidden="true" />
            <div class="row-text">
              <h3>{t.home.finish}</h3>
              <p>{open ? t.home.finishOpen : t.home.finishLocked}</p>
            </div>
            <ul class="steps">
              <li class={passed ? 'done' : open ? 'open' : 'locked'}>
                {open ? (
                  <a href={`#/exam/${GENERAL}`}>
                    {passed && <Icon n="correct" size={16} />}
                    {t.home.examStep}
                    <span class="visually-hidden">{t.home.generalStep(passed)} </span>
                    <small>{t.home.twentyQuestions}</small>
                  </a>
                ) : (
                  <span>
                    <Icon n="lock" size={16} />
                    {t.home.examStep}
                    <span class="visually-hidden">{t.home.generalLocked}</span>
                  </span>
                )}
              </li>
            </ul>
          </li>
        </ol>
      </div>
    </>
  );
}
