import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from 'preact/hooks';
import type { Answer, Question } from '../core/types.ts';
import { generator, scramble, seedFrom } from '../core/random.ts';
import { grade } from '../core/grade.ts';
import { measure, t } from '../i18n/language.ts';
import { Icon, Rich } from './basics.tsx';

interface Props<T extends Question['type']> {
  q: Extract<Question, { type: T }>;
  value: Answer | undefined;
  change: (r: Answer | undefined) => void;
  order: number[];
  /** Already corrected: nothing can be moved, and what is right and what isn't gets marked. */
  checked: boolean;
}

function Choice({ q, value, change, order, checked }: Props<'choice'>) {
  const name = useId();
  useEffect(() => {
    if (checked) return;
    const f = (ev: KeyboardEvent) => {
      const i = Number(ev.key) - 1;
      if (ev.ctrlKey || ev.metaKey || ev.altKey || !(i in order)) return;
      change(order[i]!);
    };
    addEventListener('keydown', f);
    return () => removeEventListener('keydown', f);
  }, [checked, q.id]);
  return (
    <div class="options">
      {order.map((o, i) => {
        const mark = !checked ? '' : o === q.correct ? 'correct' : o === value ? 'wrong' : 'other';
        return (
          <label key={o} class={`option ${mark}`}>
            <input type="radio" name={name} checked={value === o} disabled={checked} onChange={() => change(o)} />
            <kbd aria-hidden="true">{i + 1}</kbd>
            <Rich html={q.options[o]!} />
            {mark === 'correct' && <Icon n="correct" />}
            {mark === 'wrong' && <Icon n="wrong" />}
            {mark && mark !== 'other' && <span class="visually-hidden">{mark === 'correct' ? t.exercise.rightAnswer : t.exercise.yourAnswer}</span>}
          </label>
        );
      })}
    </div>
  );
}

function Order({ q, value, change, order, checked }: Props<'order'>) {
  const list = Array.isArray(value) && value.length === q.steps.length ? value : order;
  const box = useRef<HTMLOListElement>(null);
  const [grabbed, grab] = useState<number | null>(null);
  const [spoken, say] = useState('');
  const before = useRef(new Map<string, number>());
  const toFocus = useRef<string>('');

  const move = (from: number, to: number) => {
    if (to < 0 || to >= list.length || to === from) return;
    const n = [...list];
    n.splice(to, 0, ...n.splice(from, 1));
    change(n);
  };
  const withButton = (i: number, step: number) => {
    toFocus.current = `${list[i]}:${step}`;
    move(i, i + step);
    say(t.exercise.nowAt(i + step + 1, list.length));
  };
  // The ones that change place slide from where they were, so that the eye can follow them.
  useLayoutEffect(() => {
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    for (const li of box.current!.children as HTMLCollectionOf<HTMLElement>) {
      const k = li.dataset.k!;
      const y = li.offsetTop;
      const previous = before.current.get(k);
      if (previous !== undefined && previous !== y && !still && Number(k) !== grabbed) li.animate([{ transform: `translateY(${previous - y}px)` }, { transform: 'none' }], { duration: 160, easing: 'ease-out' });
      before.current.set(k, y);
    }
    if (toFocus.current) {
      const [k, step] = toFocus.current.split(':');
      toFocus.current = '';
      const li = box.current!.querySelector(`[data-k="${k}"]`)!;
      const b = li.querySelector<HTMLButtonElement>(`[data-step="${step}"]`)!;
      (b.disabled ? li.querySelector<HTMLButtonElement>('button:not(:disabled)')! : b).focus();
    }
  });
  const startDrag = (ev: PointerEvent, k: number) => {
    if (checked || ev.button !== 0) return;
    ev.preventDefault();
    const handle = ev.currentTarget as HTMLElement;
    handle.setPointerCapture(ev.pointerId);
    grab(k);
  };
  const drag = (ev: PointerEvent) => {
    if (grabbed === null) return;
    const rows = [...box.current!.children] as HTMLElement[];
    const from = list.indexOf(grabbed);
    const y = ev.clientY - box.current!.getBoundingClientRect().top;
    // It changes place when it goes past the middle of the next row.
    let to = from;
    rows.forEach((f, i) => {
      const middle = f.offsetTop - box.current!.offsetTop + f.offsetHeight / 2;
      if (i < from && y < middle) to = Math.min(to, i);
      if (i > from && y > middle) to = Math.max(to, i);
    });
    move(from, to);
  };
  return (
    <>
      <p class="help">{t.exercise.orderHelp}</p>
      <ol class="order" ref={box}>
        {list.map((k, i) => (
          <li key={k} data-k={k} class={`${grabbed === k ? 'grabbed' : ''} ${checked ? (k === i ? 'correct' : 'wrong') : ''}`}>
            <span class="handle" onPointerDown={(ev) => startDrag(ev, k)} onPointerMove={drag} onPointerUp={() => grab(null)} onPointerCancel={() => grab(null)}>
              <span class="place" aria-hidden="true">
                {i + 1}
              </span>
              <Rich html={q.steps[k]!} />
              {!checked && <Icon n="handle" />}
            </span>
            {!checked && (
              <span class="move">
                <button type="button" data-step="-1" disabled={i === 0} onClick={() => withButton(i, -1)} aria-label={t.exercise.up(plain(q.steps[k]!))}>
                  <Icon n="up" />
                </button>
                <button type="button" data-step="1" disabled={i === list.length - 1} onClick={() => withButton(i, 1)} aria-label={t.exercise.down(plain(q.steps[k]!))}>
                  <Icon n="down" />
                </button>
              </span>
            )}
          </li>
        ))}
      </ol>
      <p class="visually-hidden" role="status">
        {spoken}
      </p>
    </>
  );
}

function Match({ q, value, change, order, checked }: Props<'match'>) {
  const n = q.pairs.length;
  const r = Array.isArray(value) && value.length === n ? value : Array<number>(n).fill(-1);
  const [taken, take] = useState<{ side: 'left' | 'right'; k: number } | null>(null);
  const [spoken, say] = useState('');
  useEffect(() => take(null), [q.id, checked]);
  const tap = (side: 'left' | 'right', k: number) => {
    if (checked) return;
    const joined = side === 'left' ? r[k]! >= 0 : r.includes(k);
    if (taken && taken.side !== side) {
      const [i, d] = side === 'right' ? [taken.k, k] : [k, taken.k];
      const next = r.map((x) => (x === d ? -1 : x));
      next[i] = d;
      change(next);
      take(null);
      say(t.exercise.joined(plain(q.pairs[i]![0]), plain(q.pairs[d]![1])));
    } else if (taken?.k === k) take(null);
    else if (joined && !taken) {
      const next = r.map((x, i) => ((side === 'left' ? i === k : x === k) ? -1 : x));
      change(next.every((x) => x < 0) ? undefined : next);
      take({ side, k });
      say(t.exercise.unjoined);
    } else take({ side, k });
  };
  const button = (side: 'left' | 'right', k: number, text: string) => {
    const i = side === 'left' ? k : r.indexOf(k);
    const partner = i >= 0 && r[i]! >= 0 ? (side === 'left' ? q.pairs[r[i]!]![1] : q.pairs[i]![0]) : '';
    const mark = !checked || !partner ? '' : q.pairs[r[i]!]![1] === q.pairs[i]![1] ? 'correct' : 'wrong';
    return (
      <button type="button" key={k} class={`${partner ? 'joined' : ''} ${mark}`} aria-pressed={taken?.side === side && taken.k === k} disabled={checked} onClick={() => tap(side, k)}>
        <span class="token" aria-hidden="true">
          {partner ? i + 1 : ''}
        </span>
        <Rich html={text} />
        {partner && <span class="visually-hidden">{t.exercise.joinedWith(plain(partner))}</span>}
      </button>
    );
  };
  return (
    <>
      <p class="help">{t.exercise.matchHelp}</p>
      <div class="match">
        <div role="group" aria-label={t.exercise.items}>
          {q.pairs.map((x, k) => button('left', k, x[0]))}
        </div>
        <div role="group" aria-label={t.exercise.partners}>
          {order.map((k) => button('right', k, q.pairs[k]![1]))}
        </div>
      </div>
      <p class="visually-hidden" role="status">
        {spoken}
      </p>
    </>
  );
}

function Classify({ q, value, change, order, checked }: Props<'classify'>) {
  const items = q.groups.flatMap((g, i) => g.items.map((text) => ({ text, group: i })));
  const r = Array.isArray(value) && value.length === items.length ? value : Array<number>(items.length).fill(-1);
  const name = useId();
  return (
    <div class="classify">
      {order.map((k) => (
        <fieldset key={k} class={!checked ? '' : r[k] === items[k]!.group ? 'correct' : 'wrong'} disabled={checked}>
          <legend>
            <Rich html={items[k]!.text} />
          </legend>
          <div class="groups">
            {q.groups.map((g, i) => (
              <label key={i} class={checked && i === items[k]!.group ? 'answer' : ''}>
                <input type="radio" name={`${name}-${k}`} checked={r[k] === i} onChange={() => change(r.map((x, j) => (j === k ? i : x)))} />
                <Rich html={g.name} />
              </label>
            ))}
          </div>
        </fieldset>
      ))}
    </div>
  );
}

function Hint({ text }: { text: string }) {
  const [open, setOpen] = useState(false);
  return open ? (
    <Rich as="p" class="hint-text" html={text} />
  ) : (
    <button type="button" class="link" onClick={() => setOpen(true)}>
      {t.exercise.hint}
    </button>
  );
}

function Write({ q, value, change, checked }: Props<'fill'> | Props<'number'>) {
  const right = checked && grade(q, value).right;
  const numeric = q.type === 'number';
  return (
    <div class="write">
      <label>
        <span>{numeric ? t.exercise.result : t.exercise.word}</span>
        <span class="field">
          <input
            type="text"
            inputMode={numeric ? 'decimal' : 'text'}
            autocomplete="off"
            autocapitalize="off"
            spellcheck={false}
            maxLength={60}
            value={typeof value === 'string' ? value : ''}
            readOnly={checked}
            class={checked ? (right ? 'correct' : 'wrong') : ''}
            onInput={(ev) => change(ev.currentTarget.value.trim() ? ev.currentTarget.value : undefined)}
          />
          {numeric && q.unit && <span class="unit">{q.unit}</span>}
        </span>
      </label>
      {!checked && <Hint key={q.id} text={q.hint} />}
    </div>
  );
}

const plain = (html: string) => html.replace(/<[^>]+>/g, '').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&');

/** The order in which the pieces are shown: always the same for a question and a seed, in either language. */
function orderOf(q: Question, seed: number): number[] {
  const random = generator(seedFrom(q.id) ^ seed);
  switch (q.type) {
    case 'choice':
      return scramble(q.options.length, random);
    case 'order':
      return scramble(q.steps.length, random);
    case 'match':
      return scramble(q.pairs.length, random);
    case 'classify':
      return scramble(q.groups.reduce((s, g) => s + g.items.length, 0), random);
    default:
      return [];
  }
}

/** Is there something to correct yet? Ordering always has it: the order on screen. */
export function isComplete(q: Question, r: Answer | undefined): boolean {
  if (q.type === 'order') return true;
  if (r === undefined) return false;
  return !Array.isArray(r) || r.every((x) => x >= 0);
}
export const finalAnswer = (q: Question, r: Answer | undefined, seed: number): Answer => r ?? (q.type === 'order' ? orderOf(q, seed) : '');

export function Exercise({ q, seed, value, change, checked }: { q: Question; seed: number; value: Answer | undefined; change: (r: Answer | undefined) => void; checked: boolean }) {
  const order = useMemo(() => orderOf(q, seed), [q.id, seed]);
  const x = { value, change, order, checked };
  const prompt = q.type === 'fill' ? q.prompt.replace('___', `<span class="blank" role="img" aria-label="${t.exercise.blank}"></span>`) : q.prompt;
  return (
    <div class="exercise" role="group" aria-labelledby="prompt">
      <h2 id="prompt" tabIndex={-1} dangerouslySetInnerHTML={{ __html: prompt }} />
      {q.type === 'choice' && <Choice q={q} {...x} />}
      {q.type === 'order' && <Order q={q} {...x} />}
      {q.type === 'match' && <Match q={q} {...x} />}
      {q.type === 'classify' && <Classify q={q} {...x} />}
      {(q.type === 'fill' || q.type === 'number') && <Write q={q as never} {...x} />}
    </div>
  );
}

/** The right answer as text, for when it can't be seen in the exercise itself. */
export function Solution({ q }: { q: Question }) {
  switch (q.type) {
    case 'choice':
      return <Rich as="p" html={`${t.exercise.answer} <strong>${q.options[q.correct]}</strong>`} />;
    case 'order':
      return (
        <ol>
          {q.steps.map((x) => (
            <li key={x}>
              <Rich html={x} />
            </li>
          ))}
        </ol>
      );
    case 'match':
      return (
        <ul>
          {q.pairs.map(([a, b]) => (
            <li key={a}>
              <Rich html={`<strong>${a}</strong>: ${b}`} />
            </li>
          ))}
        </ul>
      );
    case 'classify':
      return (
        <ul>
          {q.groups.map((g) => (
            <li key={g.name}>
              <Rich html={`<strong>${g.name}</strong>: ${g.items.join('; ')}`} />
            </li>
          ))}
        </ul>
      );
    case 'fill':
      return (
        <p>
          {t.exercise.answer} <strong>{q.answers[0]}</strong>
        </p>
      );
    case 'number':
      return (
        <p>
          {t.exercise.answer} <strong>{measure(q.value, q.unit)}</strong>
        </p>
      );
  }
}
