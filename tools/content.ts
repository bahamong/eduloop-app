/**
 * Reads the `content/` folder, validates it and turns it into the data that the app uses, in each language.
 * The format is explained in `content/README.md`.
 */
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { Marked } from 'marked';
import { parse as readYaml } from 'yaml';
import type { FillQuestion, Language, Lesson, Level, Module, ModuleIndex, Question, Source, Term } from '../src/core/types.ts';
import { grade, normalize, solution } from '../src/core/grade.ts';

export interface Course {
  index: ModuleIndex[];
  modules: Module[];
  glossary: Term[];
}
export interface Content {
  courses: Record<Language, Course>;
  errors: string[];
  warnings: string[];
}
export const LANGUAGES: Language[] = ['en', 'es'];

const markdown = new Marked({ gfm: true });
const escape = (t: string) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const inline = (t: string) => markdown.parseInline(escape(t)) as string;
export const withoutHtml = (t: string) =>
  t.replace(/<[^>]+>/g, '').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&');

function split(raw: string, file: string): { head: Record<string, unknown>; text: string; practice: string } {
  const m = raw.replace(/\r\n/g, '\n').match(/^---\n([\s\S]*?)\n---\n([\s\S]*?)\n=== practice ===\n([\s\S]*)$/);
  if (!m) throw new Error(`${file}: the header between --- or the line "=== practice ===" is missing`);
  return { head: readYaml(m[1]!) as Record<string, unknown>, text: m[2]!, practice: m[3]! };
}

/** Draws a diagram with the words of one language in place of its {gaps}. */
type Draw = (name: string, fail: (t: string) => void) => string;

function drawer(dir: string, language: Language, errors: string[]): Draw {
  const file = `${language}/diagrams.yml`;
  const words = readYaml(readFileSync(join(dir, file), 'utf8')) as Record<string, Record<string, string>>;
  for (const name of Object.keys(words)) if (!existsSync(join(dir, 'diagrams', `${name}.svg`))) errors.push(`${file}: there is no drawing called "${name}"`);
  return (name, fail) => {
    const path = join(dir, 'diagrams', `${name}.svg`);
    if (!existsSync(path)) return fail(`there is no diagram called "${name}"`), '';
    const unused = new Set(Object.keys(words[name] ?? {}));
    const svg = readFileSync(path, 'utf8').replace(/<!--[\s\S]*?-->/g, '').replace(/>\s+</g, '><').trim();
    const drawn = svg.replace(/\{([\w-]+)\}/g, (_, gap: string) => {
      const word = words[name]?.[gap];
      if (word === undefined) fail(`${file} has no word for "${gap}" in "${name}"`);
      unused.delete(gap);
      return escape(String(word));
    });
    for (const gap of unused) fail(`${file} has a word for "${gap}", which "${name}" doesn't use`);
    return drawn.replace('<svg', '<svg aria-hidden="true" focusable="false"');
  };
}

function compileText(text: string, draw: Draw, fail: (t: string) => void): string {
  const blocks: string[] = [];
  const keep = (html: string) => `\n\n<x-block data-n="${blocks.push(html) - 1}"></x-block>\n\n`;
  const withBlocks = text.replace(/^::: (\w+) (.+)\n([\s\S]*?)\n:::$/gm, (_, type: string, value: string, inside: string) => {
    if (type === 'case') return keep(`<aside class="case"><h3>${inline(value)}</h3>${markdown.parse(inside)}</aside>`);
    if (type === 'diagram') return keep(`<figure class="diagram">${draw(value.trim(), fail)}<figcaption>${inline(inside.trim())}</figcaption></figure>`);
    fail(`unknown block ":::${type}"`);
    return '';
  });
  return (markdown.parse(withBlocks) as string)
    .replace(/<x-block data-n="(\d+)"><\/x-block>/g, (_, n: string) => blocks[Number(n)]!)
    .replace(/<table>/g, '<div class="table" tabindex="0"><table>')
    .replace(/<\/table>/g, '</table></div>')
    .replace(/>\n+</g, '><')
    .trim();
}

function compileQuestion(block: string, lesson: string): Question {
  const lines = block.split('\n').map((l) => l.trim()).filter(Boolean);
  const head = lines[0]!.match(/^\?(\d+) (\w+): (.+)$/);
  if (!head) throw new Error(`"${lines[0]}" makes no sense`);
  const [, n, type, prompt] = head as unknown as [string, string, string, string];
  const startingWith = (sign: string) => lines.slice(1).filter((l) => l.startsWith(sign)).map((l) => l.slice(sign.length).trim());
  const explanation = startingWith('! ')[0];
  if (!explanation) throw new Error('the explanation is missing (a line that starts with "!")');
  const base = { id: `${lesson}.${n}`, prompt: inline(prompt), explanation: inline(explanation) };
  const hint = inline(startingWith('~ ')[0] ?? '');
  const only = (l: string[], what: string) => {
    if (l.length !== 1) throw new Error(`it must have exactly one ${what}`);
    return l[0]!;
  };
  switch (type) {
    case 'choice': {
      const options = lines.slice(1).filter((l) => /^[-*] /.test(l));
      const right = options.filter((l) => l.startsWith('* '));
      if (right.length !== 1) throw new Error('it must have exactly one right option (*)');
      if (options.length < 3 || options.length > 4) throw new Error('it must have 3 or 4 options');
      return { ...base, type, options: options.map((l) => inline(l.slice(2))), correct: options.indexOf(right[0]!) };
    }
    case 'order': {
      const steps = lines.slice(1).filter((l) => /^\d+\. /.test(l)).map((l) => inline(l.replace(/^\d+\. /, '')));
      if (steps.length < 3 || steps.length > 6) throw new Error('it must have 3 to 6 steps');
      return { ...base, type, steps };
    }
    case 'match': {
      const pairs = startingWith('- ').map((l) => l.split(' => ').map((t) => inline(t.trim())) as [string, string]);
      if (pairs.length < 3 || pairs.length > 5 || pairs.some((p) => p.length !== 2)) throw new Error('it must have 3 to 5 pairs "a => b"');
      return { ...base, type, pairs };
    }
    case 'fill': {
      if ((prompt.match(/___/g) ?? []).length !== 1) throw new Error('the prompt must have a single ___');
      return { ...base, type, answers: only(startingWith('= '), 'line of answers').split('|').map((t) => t.trim()), hint };
    }
    case 'classify': {
      const groups = startingWith('# ').map((l) => {
        const i = l.indexOf(':');
        return { name: inline(l.slice(0, i).trim()), items: l.slice(i + 1).split('|').map((t) => inline(t.trim())) };
      });
      const total = groups.reduce((s, g) => s + g.items.length, 0);
      if (groups.length < 2 || groups.length > 4 || total < 4 || total > 8) throw new Error('it must have 2 to 4 groups and 4 to 8 items');
      return { ...base, type, groups };
    }
    case 'number': {
      const m = only(startingWith('= '), 'answer').match(/^(-?\d+(?:\.\d+)?)\s*(.*)$/);
      if (!m) throw new Error('the answer must be a number');
      return { ...base, type, value: Number(m[1]), unit: m[2]!, hint };
    }
    default:
      throw new Error(`unknown type "${type}"`);
  }
}

/** The lists of a question whose texts can't be repeated. */
function lists(q: Question): string[][] {
  switch (q.type) {
    case 'choice':
      return [q.options];
    case 'order':
      return [q.steps];
    case 'match':
      return [q.pairs.map((x) => x[0]), q.pairs.map((x) => x[1])];
    case 'classify':
      return [q.groups.flatMap((g) => g.items)];
    default:
      return [];
  }
}

function readCourse(dir: string, language: Language, errors: string[], warnings: string[]): Course {
  const here = join(dir, language);
  const sources = readYaml(readFileSync(join(here, 'sources.yml'), 'utf8')) as Record<string, { text: string; url?: string }>;
  const draw = drawer(dir, language, errors);
  const cited = new Set<string>();
  const index: ModuleIndex[] = [];
  const modules: Module[] = [];
  const folders = readdirSync(here, { withFileTypes: true }).filter((d) => d.isDirectory() && /^\d\d-/.test(d.name)).map((d) => d.name).sort();
  let longest = 0;
  let choices = 0;

  folders.forEach((folder, i) => {
    const id = folder.slice(3);
    const at = `${language}/${folder}`;
    const meta = readYaml(readFileSync(join(here, folder, 'module.yml'), 'utf8')) as Pick<ModuleIndex, 'title' | 'short' | 'description' | 'goals'>;
    if (Number(folder.slice(0, 2)) !== i + 1) errors.push(`${at}: the numbers of the folders skip one`);
    if (!meta.title || !meta.short || !meta.description || !(meta.goals?.length >= 3)) errors.push(`${at}/module.yml: something is missing or there are fewer than 3 goals`);
    if (meta.short?.length > 14) errors.push(`${at}/module.yml: "short" doesn't fit on the track (14 letters at most)`);
    const lessons: Lesson[] = [];
    const entries = (['basic', 'advanced'] as Level[]).map((level) => {
      const file = `${at}/${level}.md`;
      const fail = (t: string) => errors.push(`${file}: ${t}`);
      const lesson = `${id}-${level === 'basic' ? 'b' : 'a'}`;
      const { head, text, practice } = split(readFileSync(join(dir, file), 'utf8'), file);
      const questions: Question[] = [];
      for (const block of practice.split(/\n(?=\?)/).map((b) => b.trim()).filter(Boolean)) {
        try {
          const q = compileQuestion(block, lesson);
          if (questions.some((x) => x.id === q.id)) throw new Error(`the number ${q.id} is repeated`);
          if (!grade(q, solution(q)).right) throw new Error('its own solution is not accepted');
          for (const list of lists(q)) if (new Set(list.map((t) => normalize(withoutHtml(t)))).size !== list.length) throw new Error('there are repeated texts');
          if ((q.type === 'fill' || q.type === 'number') && !q.hint) throw new Error('the hint is missing (a line that starts with "~")');
          if (q.type === 'choice') {
            choices++;
            const size = q.options.map((o) => withoutHtml(o).length);
            if (size.every((l, k) => k === q.correct || l < size[q.correct]! * 0.95)) longest++;
          }
          questions.push(q);
        } catch (e) {
          fail(`question "${block.split('\n')[0]!.slice(0, 60)}": ${(e as Error).message}`);
        }
      }
      if (questions.length < 7) fail(`it has ${questions.length} questions and the minimum is 7`);
      if (new Set(questions.map((q) => q.type)).size < 4) fail('it uses fewer than 4 types of exercise');
      const ids = (head.sources as string[] | undefined) ?? [];
      if (!ids.length) fail('it cites no source');
      const used: Source[] = [];
      for (const s of ids) {
        cited.add(s);
        if (sources[s]) used.push({ id: s, ...sources[s] });
        else fail(`it cites the source "${s}", which is not in sources.yml`);
      }
      const words = text.split(/\s+/).length;
      if (words < 180) fail(`the text has ${words} words and the minimum is 180`);
      const html = compileText(text, draw, fail);
      if (/<h1/.test(html)) fail('the headings of the text start at ##');
      lessons.push({ id: lesson, html, questions, sources: used });
      for (const field of ['title', 'summary']) if (!head[field]) fail(`"${field}" is missing in the header`);
      return {
        id: lesson,
        level,
        title: String(head.title),
        summary: String(head.summary),
        // Reading at 180 words a minute plus half a minute for each exercise.
        minutes: Math.max(1, Math.round(words / 180 + questions.length / 2)),
        questions: questions.map((q) => q.id),
      };
    });
    index.push({ id, number: i + 1, title: meta.title, short: meta.short, description: meta.description, goals: meta.goals, lessons: entries as ModuleIndex['lessons'] });
    modules.push({ id, lessons });
  });

  if (choices && longest / choices > 0.4) warnings.push(`${language}: in ${longest} of ${choices} choice questions the right answer is the longest one: it can be guessed`);
  for (const s of Object.keys(sources)) if (!cited.has(s)) warnings.push(`${language}/sources.yml: nobody cites "${s}"`);

  const file = `${language}/glossary.md`;
  const known = new Set(index.flatMap((m) => m.lessons.map((l) => l.id)));
  const glossary: Term[] = [];
  for (const line of readFileSync(join(dir, file), 'utf8').split('\n')) {
    if (!line.startsWith('- ')) continue;
    const m = line.match(/^- \*\*(.+?)\*\* \[(.+?)\]: (.+)$/);
    if (!m) errors.push(`${file}: "${line.slice(0, 50)}" makes no sense`);
    else if (!known.has(m[2]!)) errors.push(`${file}: "${m[1]}" points to the lesson "${m[2]}", which doesn't exist`);
    else glossary.push({ term: m[1]!, lesson: m[2]!, definition: inline(m[3]!) });
  }
  const names = glossary.map((x) => normalize(x.term));
  names.forEach((n, i) => names.indexOf(n) !== i && errors.push(`${file}: "${glossary[i]!.term}" is repeated`));
  glossary.sort((a, b) => a.term.localeCompare(b.term, language));
  return { index, modules, glossary };
}

/** What must be the same in both languages, so that a practice or a grade means the same in either of them. */
function outline(q: Question): string {
  switch (q.type) {
    case 'choice':
      return `choice with ${q.options.length} options, the right one is number ${q.correct + 1}`;
    case 'order':
      return `order with ${q.steps.length} steps`;
    case 'match':
      return `match with ${q.pairs.length} pairs`;
    case 'classify':
      return `classify with groups of ${q.groups.map((g) => g.items.length).join(', ')}`;
    case 'number':
      return `number, the answer is ${q.value}`;
    case 'fill':
      return 'fill';
  }
}

function compare(a: Course, b: Course, errors: string[]): void {
  const same = (what: string, x: unknown, y: unknown) => {
    if (String(x) !== String(y)) errors.push(`${what} is not the same in both languages: ${LANGUAGES[0]} has "${x}" and ${LANGUAGES[1]} has "${y}"`);
  };
  same('The list of modules', a.index.map((m) => m.id), b.index.map((m) => m.id));
  a.modules.forEach((m, i) => {
    same(`${m.id}: the number of goals`, a.index[i]?.goals.length, b.index[i]?.goals.length);
    m.lessons.forEach((l, k) => {
      const other = b.modules[i]?.lessons[k];
      if (!other) return;
      same(`${l.id}: the list of sources`, l.sources.map((s) => s.id), other.sources.map((s) => s.id));
      same(`${l.id}: the list of questions`, l.questions.map((q) => q.id), other.questions.map((q) => q.id));
      for (const tag of ['h2', 'h3', 'table', 'figure', 'aside', 'li', 'tr', 'pre', 'blockquote']) same(`${l.id}: the number of <${tag}>`, l.html.split(`<${tag}`).length - 1, other.html.split(`<${tag}`).length - 1);
      l.questions.forEach((q, n) => other.questions[n] && same(`${q.id}`, outline(q), outline(other.questions[n])));
    });
  });
  const lessons = (c: Course) => c.glossary.map((x) => x.lesson).sort();
  same('The number of terms that the glossary links to each lesson', lessons(a), lessons(b));
}

/** A word is also right in the other language: many people learned it that way, and they may switch halfway. */
function shareAnswers(a: Course, b: Course): void {
  const fills = (c: Course) => new Map(c.modules.flatMap((m) => m.lessons.flatMap((l) => l.questions)).flatMap((q): [string, FillQuestion][] => (q.type === 'fill' ? [[q.id, q]] : [])));
  const [x, y] = [fills(a), fills(b)];
  for (const [id, q] of x) {
    const other = y.get(id);
    if (!other) continue;
    const add = (own: string[], more: string[]) => [...own, ...more.filter((w) => !own.some((o) => normalize(o) === normalize(w)))];
    [q.answers, other.answers] = [add(q.answers, other.answers), add(other.answers, q.answers)];
  }
}

export function readContent(root: string): Content {
  const dir = join(root, 'content');
  const errors: string[] = [];
  const warnings: string[] = [];
  const courses = { en: readCourse(dir, 'en', errors, warnings), es: readCourse(dir, 'es', errors, warnings) };
  compare(courses.en, courses.es, errors);
  shareAnswers(courses.en, courses.es);
  return { courses, errors, warnings };
}
