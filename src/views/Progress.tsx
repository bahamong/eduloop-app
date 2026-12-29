import { course } from '../state/course.ts';
import { useStore } from '../state/store.ts';
import { formatNumber, formatWeekday, percent, t } from '../i18n/language.ts';
import { accuracy, lastWeek, streak, totalProgress, weakTopics } from '../core/progress.ts';
import { dateOfDay, dayOf } from '../core/time.ts';
import { Lap, Title } from '../components/basics.tsx';

/** Points of the last seven days. A single series: only today and the highest day carry a label. */
function Week({ data, today }: { data: { day: number; points: number }[]; today: number }) {
  const top = Math.max(...data.map((d) => d.points), 1);
  const highest = data.findLast((d) => d.points === top);
  const name = (day: number, width: 'short' | 'long') => (day === today ? t.progress.today : formatWeekday(dateOfDay(day), width));
  return (
    <table class="week">
      <caption>{t.progress.week}</caption>
      <thead>
        <tr>
          {data.map((d) => (
            <th key={d.day} scope="col">
              <span aria-hidden="true">{name(d.day, 'short')}</span>
              <span class="visually-hidden">{name(d.day, 'long')}</span>
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        <tr>
          {data.map((d) => (
            <td key={d.day} tabIndex={0} class={d.day === today || d === highest ? 'with-value' : ''}>
              <span class="bar" style={{ height: `${(d.points / top) * 100}%` }}>
                <b>{d.points}</b>
              </span>
            </td>
          ))}
        </tr>
      </tbody>
    </table>
  );
}

const Pending = () => (
  <span class="nothing">
    <span aria-hidden="true">–</span>
    <span class="visually-hidden">{t.progress.pending}</span>
  </span>
);

export function Progress() {
  const s = useStore();
  const today = dayOf(Date.now());
  const total = totalProgress(s, course);
  const a = accuracy(s);
  const days = streak(s, today);
  const weak = weakTopics(s, course);
  const title = t.progress.title(s.profile.name);
  if (a.pct === null)
    return (
      <div class="page">
        <Title tab={t.progress.tab}>{title}</Title>
        <p class="lead">{t.progress.empty}</p>
        <a class="button" href="#/">
          {t.progress.pickLesson}
        </a>
      </div>
    );
  return (
    <div class="page">
      <Title tab={t.progress.tab}>{title}</Title>
      <div class="scoreboard">
        <Lap pct={(total.done / total.total) * 100} width={150} />
        <p>
          <strong>{t.progress.course(total.pct)}</strong>
          {t.progress.steps(total.done, total.total)}
        </p>
      </div>
      <dl class="stats">
        <div>
          <dt>{t.progress.points}</dt>
          <dd>{formatNumber(s.points)}</dd>
        </div>
        <div>
          <dt>{t.progress.accuracy}</dt>
          <dd>{percent(a.pct)}</dd>
          <dd class="note">{t.progress.ofAnswers(a.right, a.right + a.wrong)}</dd>
        </div>
        <div>
          <dt>{t.progress.streak}</dt>
          <dd>{t.progress.days(days)}</dd>
          {!s.days[today] && days > 0 && <dd class="note">{t.progress.keepStreak}</dd>}
        </div>
      </dl>
      <Week data={lastWeek(s, today)} today={today} />
      <h2>{t.progress.hardest}</h2>
      {weak.length ? (
        <ul class="weak">
          {weak.map((d) => (
            <li key={d.module.id}>
              <a href={`#/m/${d.module.id}`}>{d.module.title}</a>
              <span>{t.progress.missed(d.wrong, d.attempts, d.pct)}</span>
            </li>
          ))}
        </ul>
      ) : (
        <p>{t.progress.noneHard}</p>
      )}
      <h2>{t.progress.byModule}</h2>
      <div class="table" tabIndex={0} role="region" aria-label={t.progress.table}>
        <table>
          <thead>
            <tr>
              <th scope="col">{t.progress.module}</th>
              <th scope="col">{t.progress.basic}</th>
              <th scope="col">{t.progress.advanced}</th>
              <th scope="col">{t.progress.exam}</th>
            </tr>
          </thead>
          <tbody>
            {course.map((m) => (
              <tr key={m.id}>
                <th scope="row">
                  <a href={`#/m/${m.id}`}>
                    {m.number}. {m.short}
                  </a>
                </th>
                {m.lessons.map((l) => (
                  <td key={l.id}>{s.lessons[l.id]?.done ? percent(s.lessons[l.id]!.best) : <Pending />}</td>
                ))}
                <td>{s.exams[m.id] ? percent(s.exams[m.id]!.best) : <Pending />}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p class="note">{t.progress.note}</p>
    </div>
  );
}
