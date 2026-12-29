/**
 * Takes the screenshots of the README and the picture that appears when the link is shared.
 * Usage: npm run build && npm run preview (in another terminal) && node tools/screenshots.ts
 */
import { mkdirSync } from 'node:fs';
import { chromium, devices, type BrowserContextOptions, type Page } from '@playwright/test';
import { readContent } from './content.ts';
import { newState, type State } from '../src/core/state.ts';
import { serialize } from '../src/core/saved.ts';
import { dayOf } from '../src/core/time.ts';

const ROOT = `${import.meta.dirname}/..`;
const { index } = readContent(ROOT).courses.en;
const today = dayOf(Date.now());
mkdirSync(`${ROOT}/screenshots`, { recursive: true });

/** A course halfway through, made up so that the screenshots show every state. */
const example = (theme: 'light' | 'dark'): State => ({
  ...newState('en'),
  points: 1180,
  lessons: Object.fromEntries(index.slice(0, 5).flatMap((m, i) => m.lessons.slice(0, i < 3 ? 2 : i < 4 ? 1 : 0).map((l) => [l.id, { read: 1, done: 1, best: 90 }]))),
  exams: Object.fromEntries(index.slice(0, 2).map((m) => [m.id, { best: 90, attempts: 1, last: 90, passed: 1 }])),
  questions: Object.fromEntries(index.slice(0, 4).flatMap((m, n) => m.lessons.flatMap((l) => l.questions.map((id, i) => [id, { right: 1, wrong: (i * 7 + n) % 5 === 0 ? 1 : 0, box: 1, due: today + 2, last: 1 }])))),
  days: Object.fromEntries([70, 120, 60, 0, 150, 90, 40].map((points, i) => [today - 6 + i, { points, right: points / 10, wrong: Math.round(points / 60) }])),
  settings: { ...newState('en').settings, theme },
});

const browser = await chromium.launch();
async function open(path: string, theme: 'light' | 'dark', o: BrowserContextOptions): Promise<Page> {
  const c = await browser.newContext({ ...o, locale: 'en-US', serviceWorkers: 'block' });
  await c.addInitScript((t) => localStorage.setItem('eduloop', t), serialize(example(theme)));
  const p = await c.newPage();
  await p.goto(`http://localhost:4173/${path}`);
  await p.locator('main h1, main #prompt').first().waitFor();
  await p.evaluate(() => document.fonts.ready);
  await p.waitForTimeout(700);
  return p;
}
const desktop = { viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1.5 };
const phone = { ...devices['Pixel 7'], viewport: { width: 412, height: 860 }, deviceScaleFactor: 2 };

await (await open('', 'light', desktop)).screenshot({ path: `${ROOT}/screenshots/track.png` });
await (await open('', 'dark', phone)).screenshot({ path: `${ROOT}/screenshots/phone-track.png` });
await (await open('#/read/design-b', 'light', phone)).screenshot({ path: `${ROOT}/screenshots/phone-lesson.png` });
await (await open('#/practice/requirements-a', 'light', phone)).screenshot({ path: `${ROOT}/screenshots/phone-exercise.png` });
await (await open('#/progress', 'light', phone)).screenshot({ path: `${ROOT}/screenshots/phone-progress.png` });

const cover = await open('', 'light', { viewport: { width: 1200, height: 630 } });
await cover.addStyleTag({ content: '.menu,.counters,.center .button,.center p,.page{display:none!important}.velodrome{padding-top:1.5rem}.rows,main h2{display:none}html,body{background:var(--velodrome)!important}.center h1{font-size:3rem}' });
await cover.evaluate(() => (document.querySelector('.center h1')!.textContent = 'The software life cycle'));
await cover.screenshot({ path: `${ROOT}/public/cover.png` });
await browser.close();
