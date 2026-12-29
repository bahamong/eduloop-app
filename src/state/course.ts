import { useEffect, useState } from 'preact/hooks';
import loaders from 'virtual:course';
import type { Language, Lesson, LessonIndex, Module, ModuleIndex, Question, Term } from '../core/types.ts';
import { index, language, switchLanguage, t } from '../i18n/language.ts';
import { lmsModule } from '../platform/mode.ts';

/** The index of the course in the current language. In an LMS each package shows a single module. */
export let course: ModuleIndex[] = [];

export const findModule = (id: string): ModuleIndex | undefined => course.find((m) => m.id === id);
export function findLesson(id: string): { module: ModuleIndex; lesson: LessonIndex } | undefined {
  for (const module of course) {
    const lesson = module.lessons.find((l) => l.id === id);
    if (lesson) return { module, lesson };
  }
  return undefined;
}
export const moduleOfQuestion = (id: string): string => id.slice(0, id.lastIndexOf('.')).replace(/-[ab]$/, '');

/** What has been downloaded: each module, and the glossary. The key carries the language, as in `es/process`. */
const ready = new Map<string, unknown>();
async function load(ids: string[], from: Language): Promise<void> {
  await Promise.all(
    ids.map(async (id) => {
      const key = `${from}/${id}`;
      if (!ready.has(key)) ready.set(key, (await loaders[from][id]!()).default);
    }),
  );
}
const readyModule = (id: string) => ready.get(`${language}/${id}`) as Module | undefined;
export const readyLesson = (module: string, id: string): Lesson | undefined => readyModule(module)?.lessons.find((l) => l.id === id);
export const readyQuestion = (id: string): Question | undefined =>
  readyModule(moduleOfQuestion(id))
    ?.lessons.flatMap((l) => l.questions)
    .find((q) => q.id === id);
export const GLOSSARY = 'glossary';
export const readyGlossary = (): Term[] => ready.get(`${language}/${GLOSSARY}`) as Term[];

/** Changes the whole app: texts, course, and whatever was already open. */
export async function changeLanguage(to: Language): Promise<void> {
  const open = [...ready.keys()].filter((k) => k.startsWith(`${language}/`)).map((k) => k.split('/')[1]!);
  await switchLanguage(to, load(open, to));
  course = lmsModule ? index.filter((m) => m.id === lmsModule) : index;
  document.documentElement.lang = language;
  document.querySelector('meta[name=description]')?.setAttribute('content', t.description);
  document.querySelector('link[rel=manifest]')?.setAttribute('href', language === 'es' ? './manifest.es.webmanifest' : './manifest.webmanifest');
}

export type Loading = 'loading' | 'ready' | 'failed';

/** Downloads the parts of the course that are needed. If they are already here it answers at once, without blinking. */
export function useParts(ids: string[]): Loading {
  const wanted = [...new Set(ids)];
  const key = [language, ...wanted].join('/');
  const here = wanted.every((id) => ready.has(`${language}/${id}`));
  const [failed, setFailed] = useState('');
  const [, repaint] = useState(0);
  useEffect(() => {
    if (here) return;
    let alive = true;
    load(wanted, language).then(
      () => alive && (setFailed(''), repaint((n) => n + 1)),
      () => alive && setFailed(key),
    );
    return () => void (alive = false);
  }, [key]);
  if (here) return 'ready';
  return failed === key ? 'failed' : 'loading';
}

/**
 * Loads the page again if the network is back. Asking for the module again is not enough:
 * some browsers remember that an import() failed and don't repeat it.
 */
export async function retry(): Promise<boolean> {
  const online = await fetch(location.pathname, { method: 'HEAD', cache: 'no-store' }).then((r) => r.ok, () => false);
  if (online) location.reload();
  return online;
}
