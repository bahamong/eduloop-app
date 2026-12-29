import { useEffect, useRef, useState } from 'preact/hooks';
import { findLesson, readyLesson, useParts } from '../state/course.ts';
import { change, useStore } from '../state/store.ts';
import { language, t } from '../i18n/language.ts';
import { moduleProgress } from '../core/progress.ts';
import { markRead } from '../core/game.ts';
import { explain } from '../core/notice.ts';
import { prepareVoice, type Voice } from '../platform/speech.ts';
import { Icon, Title, Wait } from '../components/basics.tsx';
import { NotFound } from './NotFound.tsx';

/** Reads the article block by block and marks the one being read. */
function Listen({ article }: { article: { current: HTMLElement | null } }) {
  const [playing, setPlaying] = useState(false);
  const [note, setNote] = useState('');
  const voice = useRef<Voice | null>(null);
  const turn = useRef(0);
  const stop = () => {
    turn.current++;
    voice.current?.hush();
    article.current?.querySelector('.being-read')?.classList.remove('being-read');
    setPlaying(false);
  };
  // On leaving, and if the language changes: each one has its own voice.
  useEffect(
    () => () => {
      stop();
      voice.current = null;
      setNote('');
    },
    [language],
  );
  const play = async () => {
    const mine = ++turn.current;
    setNote('');
    setPlaying(true);
    try {
      voice.current ??= await prepareVoice();
      if (voice.current.online) setNote(t.read.online);
      const blocks = article.current!.querySelectorAll<HTMLElement>(':scope > :is(p, h2, h3, blockquote, figure), :scope > :is(ul, ol) > li, :scope > aside > *, tr');
      for (const b of blocks) {
        if (mine !== turn.current) return;
        const text = (b.querySelector('figcaption') ?? b).textContent?.replace(/\s+/g, ' ').trim();
        if (!text) continue;
        b.classList.add('being-read');
        b.scrollIntoView({ block: 'nearest', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
        await voice.current.speak(b.tagName === 'TR' ? [...b.children].map((c) => c.textContent).join(': ') : text);
        b.classList.remove('being-read');
      }
      if (mine === turn.current) setPlaying(false);
    } catch (e) {
      // On the phone, stopping the voice also arrives as an error.
      if (mine !== turn.current) return;
      stop();
      setNote(explain(e));
    }
  };
  return (
    <div class="listen">
      <button class="button quiet" aria-pressed={playing} onClick={() => (playing ? stop() : void play())}>
        <Icon n={playing ? 'stop' : 'voice'} /> {playing ? t.read.stop : t.read.listen}
      </button>
      <p role="status">{note}</p>
    </div>
  );
}

export function Read({ id }: { id: string }) {
  const s = useStore();
  const found = findLesson(id);
  const loading = useParts(found ? [found.module.id] : []);
  const article = useRef<HTMLElement>(null);
  const ready = loading === 'ready' && found !== undefined;
  useEffect(() => {
    if (ready) change((x) => markRead(x, id, Date.now()));
  }, [ready, id]);
  if (!found) return <NotFound />;
  const { module, lesson } = found;
  const basic = module.lessons[0];
  if (lesson.level === 'advanced' && !moduleProgress(s, module).opensAdvanced)
    return (
      <div class="page">
        <Title tab={lesson.title}>{t.read.locked}</Title>
        <p class="lead">{t.read.needs(lesson.title, basic.title)}</p>
        <a class="button" href={`#/read/${basic.id}`}>
          {t.read.toBasic}
        </a>
      </div>
    );
  if (!ready) return <Wait loading={loading} what={t.loading.lesson} />;
  const l = readyLesson(module.id, id)!;
  return (
    <>
      <div class="page">
        <p class="crumb">
          <a href={`#/m/${module.id}`}>
            {module.number}. {module.title}
          </a>
          {t.read.level(lesson.level)}
        </p>
        <Title tab={lesson.title}>{lesson.title}</Title>
        <p class="lead">{lesson.summary}</p>
        <Listen article={article} />
        <article ref={article} class="reading" dangerouslySetInnerHTML={{ __html: l.html }} />
        <section class="sources">
          <h2>{t.read.sources}</h2>
          <ul>
            {l.sources.map((f) => (
              <li key={f.id}>
                {f.url ? (
                  <a href={f.url} target="_blank" rel="noreferrer">
                    {f.text}
                  </a>
                ) : (
                  f.text
                )}
              </li>
            ))}
          </ul>
        </section>
      </div>
      <div class="action-bar">
        <a class="button large" href={`#/practice/${id}`}>
          {t.read.practice}
        </a>
        <span>{t.read.about(lesson.questions.length)}</span>
      </div>
    </>
  );
}
