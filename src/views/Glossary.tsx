import { useMemo, useState } from 'preact/hooks';
import { findLesson, GLOSSARY, readyGlossary, useParts } from '../state/course.ts';
import { language, t } from '../i18n/language.ts';
import { normalize } from '../core/grade.ts';
import { Rich, Title, Wait } from '../components/basics.tsx';

const prepare = () =>
  readyGlossary()
    .filter((x) => findLesson(x.lesson))
    .map((x) => ({ ...x, key: normalize(x.term), all: normalize(`${x.term} ${x.definition.replace(/<[^>]+>/g, ' ')}`) }));

export function Glossary() {
  const loading = useParts([GLOSSARY]);
  return loading === 'ready' ? <Terms /> : <Wait loading={loading} what={t.loading.screen} />;
}

function Terms() {
  const [text, setText] = useState('');
  const terms = useMemo(prepare, [language]);
  const q = normalize(text);
  // First the ones that start like that, then the ones with it in the name, and last in the definition.
  const list = useMemo(() => {
    if (!q) return terms;
    const score = (x: (typeof terms)[number]) => (x.key.startsWith(q) ? 0 : x.key.includes(q) ? 1 : 2);
    return terms.filter((x) => x.all.includes(q)).sort((a, b) => score(a) - score(b));
  }, [q, terms]);
  let letter = '';
  return (
    <div class="page">
      <Title tab={t.glossary.title}>{t.glossary.title}</Title>
      <label class="search">
        <span>{t.glossary.search}</span>
        <input type="search" value={text} onInput={(e) => setText(e.currentTarget.value)} placeholder={t.glossary.placeholder} autocomplete="off" enterkeyhint="search" />
      </label>
      <p class="note" role="status">
        {q ? t.glossary.results(list.length) : t.glossary.total(terms.length)}
      </p>
      {list.length === 0 && <p>{t.glossary.nothing(text.trim())}</p>}
      <dl class="glossary">
        {list.map((x) => {
          const l = x.key[0]!.toUpperCase();
          const isNew = !q && l !== letter;
          letter = l;
          return (
            <div key={x.term} class={isNew ? 'new-letter' : ''} data-letter={isNew ? l : undefined}>
              <dt>{x.term}</dt>
              <dd>
                <Rich html={x.definition} /> <a href={`#/read/${x.lesson}`}>{t.glossary.see(findLesson(x.lesson)!.lesson.title)}</a>
              </dd>
            </div>
          );
        })}
      </dl>
    </div>
  );
}
