import type { ComponentChildren } from 'preact';
import { useEffect, useId, useLayoutEffect, useRef, useState } from 'preact/hooks';
import { arrive } from '../state/router.ts';
import { retry, type Loading } from '../state/course.ts';
import { language, t } from '../i18n/language.ts';

const SHAPES = {
  track: 'M8 6h8a6 6 0 0 1 0 12H8A6 6 0 0 1 8 6Z M12 4v4',
  review: 'M4 12a8 8 0 1 1 2.5 5.8 M4 19v-4.5h4.5',
  glossary: 'M5 4.5h11a3 3 0 0 1 3 3V20H8a3 3 0 0 1-3-3Z M9 9h6 M9 13h4',
  progress: 'M5 20v-6 M12 20V5 M19 20v-9',
  settings: 'M4 8h9 M19 8h1 M4 16h1 M11 16h9 M16 5.5v5 M8 13.5v5',
  life: 'M12 20S4 15 4 9.2A4.2 4.2 0 0 1 12 7a4.2 4.2 0 0 1 8 2.2C20 15 12 20 12 20Z',
  streak: 'M12 3c1 4 5 5.5 5 10a5 5 0 0 1-10 0c0-2 1-3 2-4 .5 1.5 1.5 2 2 2 0-3-.5-5 1-8Z',
  lock: 'M6 11h12v9H6Z M8.5 11V8a3.5 3.5 0 0 1 7 0v3',
  correct: 'M5 12.5 10 17.5 19 7',
  wrong: 'M6.5 6.5 17.5 17.5 M17.5 6.5 6.5 17.5',
  close: 'M6 6 18 18 M18 6 6 18',
  voice: 'M4 10v4h3.5L12 18V6L7.5 10Z M15.5 9.5a4 4 0 0 1 0 5 M18 7a8 8 0 0 1 0 10',
  stop: 'M7 7h10v10H7Z',
  up: 'M6 14.5 12 8.5 18 14.5',
  down: 'M6 9.5 12 15.5 18 9.5',
  handle: 'M5 9h14 M5 15h14',
} as const;
export type IconName = keyof typeof SHAPES;

export const Icon = ({ n, size = 22 }: { n: IconName; size?: number }) => (
  <svg class="icon" width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" focusable="false">
    <path d={SHAPES[n]} />
  </svg>
);

/** Formatted text that comes from the content of the course, already compiled and with no code from anyone else. */
export const Rich = ({ html, as: C = 'span', class: c }: { html: string; as?: 'span' | 'div' | 'p' | 'h2'; class?: string }) => (
  <C class={c} dangerouslySetInnerHTML={{ __html: html }} />
);

/** The heading of each screen. It takes the focus on arrival, for people who use a keyboard or a screen reader. */
export function Title({ children, tab }: { children: ComponentChildren; tab: string }) {
  const shownIn = useRef(language);
  useEffect(() => {
    document.title = tab ? `${tab} | EduLoop` : t.title;
    // A change of language is not a change of screen: the focus stays where it was.
    if (shownIn.current === language) arrive();
    shownIn.current = language;
  }, [tab, language]);
  return <h1 tabIndex={-1}>{children}</h1>;
}

/** The track in small: shows how much of the lap is done. */
export function Lap({ pct, label, width = 44 }: { pct: number; label?: string; width?: number }) {
  return (
    <svg class="lap" width={width} height={width * 0.6} viewBox="0 0 50 30" role={label ? 'img' : undefined} aria-label={label} aria-hidden={label ? undefined : 'true'}>
      <path class="lap-track" d="M15 4H35A11 11 0 0 1 35 26H15A11 11 0 0 1 15 4Z" />
      {pct > 0 && <path class="lap-done" pathLength={100} style={{ strokeDasharray: `${Math.min(100, pct)} 100` }} d="M15 4H35A11 11 0 0 1 35 26H15A11 11 0 0 1 15 4Z" />}
    </svg>
  );
}

/** While something is being downloaded, or if it could not be. */
export function Wait({ loading, what }: { loading: Loading; what: string }) {
  const [slow, setSlow] = useState(false);
  const [still, setStill] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setSlow(true), 300);
    return () => clearTimeout(timer);
  }, []);
  if (loading === 'failed')
    return (
      <div class="notice" role="alert">
        <h1 tabIndex={-1}>{t.loading.failed(what)}</h1>
        <p>{t.loading.offline}</p>
        <button class="button" onClick={() => void retry().then((online) => setStill(!online))}>
          {t.loading.retry}
        </button>
        {still && <p>{t.loading.still}</p>}
      </div>
    );
  return (
    <div class="loading" role="status">
      {slow && t.loading.opening(what)}
    </div>
  );
}

export function Dialog({ open, title, close, children }: { open: boolean; title: string; close: () => void; children: ComponentChildren }) {
  const r = useRef<HTMLDialogElement>(null);
  const id = useId();
  // Before painting: closing it later would cover what is new for an instant, and whatever is typed would be lost.
  useLayoutEffect(() => {
    const d = r.current!;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);
  return (
    <dialog ref={r} aria-labelledby={id} onClose={close} onClick={(e) => e.target === r.current && r.current!.close()}>
      <div class="dialog">
        <h2 id={id}>{title}</h2>
        {children}
      </div>
    </dialog>
  );
}
