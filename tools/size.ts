/** Measures dist/ compressed and fails if anything goes over its limit. Usage: npm run build && npm run size */
import { appendFileSync, readFileSync, readdirSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { LANGUAGES } from './content.ts';

const DIST = `${import.meta.dirname}/../dist`;
// GitHub Pages compresses text with gzip; the font already comes compressed.
const weigh = (a: string) => {
  const b = readFileSync(`${DIST}/${a}`);
  return (a.endsWith('.woff2') || a.endsWith('.png') ? b.length : gzipSync(b, { level: 6 }).length) / 1024;
};
const sum = (l: string[]) => l.reduce((s, a) => s + weigh(a), 0);

/** What a file loads no matter what, without counting what is downloaded later with import(). */
function withImports(a: string, seen = new Set<string>()): Set<string> {
  if (seen.has(a)) return seen;
  seen.add(a);
  for (const [, b] of readFileSync(`${DIST}/${a}`, 'utf8').matchAll(/(?:from|import)\s*["']\.\/([\w.-]+\.js)["']/g)) withImports(`assets/${b}`, seen);
  return seen;
}

const html = readFileSync(`${DIST}/index.html`, 'utf8');
const program = [...withImports(/<script type="module"[^>]*src="\.\/([^"]+)"/.exec(html)![1]!)];
const packs = JSON.parse(/var packs = (\{.*?\});/.exec(html)![1]!) as Record<string, string>;
// Each person downloads a single language on the first visit: the heavier one counts.
const texts = Math.max(...LANGUAGES.map((l) => weigh(packs[l]!)));
const assets = readdirSync(`${DIST}/assets`).map((a) => `assets/${a}`);
const font = assets.filter((a) => /archivo-.*woff2$/.test(a));
const ids = readdirSync(`${DIST}/../content/en`, { withFileTypes: true }).filter((d) => d.isDirectory() && /^\d/.test(d.name)).map((d) => d.name.replace(/^\d+-/, ''));
const modules = LANGUAGES.flatMap((l) => ids.map((m) => assets.find((a) => a.startsWith(`assets/${l}-${m}-`))!));
const heaviest = Math.max(...modules.map(weigh));
const offline = JSON.parse(/const FILES = (\[.*?\]);/s.exec(readFileSync(`${DIST}/sw.js`, 'utf8'))![1]!) as string[];

const rows: [string, number, number][] = [
  ['Page with styles', weigh('index.html'), 14],
  ['Initial program', sum(program), 32],
  ['Texts of one language', texts, 14],
  ['Font', sum(font), 45],
  ['Whole first visit', weigh('index.html') + sum(program) + texts + sum(font) + weigh('icon.svg'), 90],
  ['Heaviest module', heaviest, 9],
  ['Whole course offline, 2 languages', sum(offline.map((a) => (a === './' ? 'index.html' : a))), 260],
];
const kb = (n: number) => `${n.toFixed(1)} KB`;
const over = rows.filter(([, v, limit]) => v > limit);
for (const [n, v, limit] of rows) console.log(`${v > limit ? 'OVER' : 'ok  '}  ${n.padEnd(34)} ${kb(v).padStart(9)} of ${kb(limit)}`);
if (process.env.GITHUB_STEP_SUMMARY)
  appendFileSync(process.env.GITHUB_STEP_SUMMARY, `| Compressed size | Measured | Limit |\n|---|---|---|\n${rows.map(([n, v, l]) => `| ${n} | ${kb(v)} | ${kb(l)} |`).join('\n')}\n`);
if (over.length) {
  console.error(`\nOver the limit: ${over.map(([n]) => n.toLowerCase()).join(', ')}. Remove some weight or load it later.`);
  process.exit(1);
}
