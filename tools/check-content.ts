import { LANGUAGES, readContent } from './content.ts';

const c = readContent(new URL('..', import.meta.url).pathname);
for (const w of c.warnings) console.warn(`Warning: ${w}`);
for (const e of c.errors) console.error(`Error: ${e}`);
for (const l of LANGUAGES) {
  const { index, modules, glossary } = c.courses[l];
  const questions = modules.flatMap((m) => m.lessons.flatMap((x) => x.questions));
  const byType = Object.entries(Object.groupBy(questions, (q) => q.type)).map(([type, list]) => `${type} ${list!.length}`);
  console.log(`${l}: ${index.length} modules, ${index.length * 2} lessons, ${questions.length} questions (${byType.join(', ')}), ${glossary.length} terms.`);
}
process.exit(c.errors.length ? 1 : 0);
