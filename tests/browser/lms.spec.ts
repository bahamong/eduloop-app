import { expect, test, type Page } from '@playwright/test';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { strFromU8, unzipSync } from 'fflate';
import { answer, courses, index, inLanguage, lessons, watch } from './helpers.ts';
import { deserialize, serializeLms } from '../../src/core/saved.ts';
import { newState } from '../../src/core/state.ts';
import type { Language } from '../../src/core/types.ts';

test.skip(!!process.env.PUBLISHED, 'It uses the package that was just built');
const ROOT = `${import.meta.dirname}/../..`;
const packages = {} as Record<Language, Record<string, Uint8Array>>;
test.beforeAll(({}, info) => {
  const folder = info.outputPath('scorm');
  execFileSync(process.execPath, ['tools/scorm.ts', folder], { cwd: ROOT });
  packages.es = unzipSync(readFileSync(`${folder}/eduloop-scorm-1.2.zip`));
  packages.en = unzipSync(readFileSync(`${folder}/eduloop-scorm-1.2-en.zip`));
});

const TYPES: Record<string, string> = { html: 'text/html', js: 'text/javascript', svg: 'image/svg+xml', woff2: 'font/woff2' };

/** A minimal platform that does what SCORM 1.2 asks for and writes down everything it gets. It doesn't declare UTF-8, like some old ones. */
async function openInPlatform(page: Page, language: Language, module: string, cmi: Record<string, string>): Promise<void> {
  await page.route('https://lms.test/**', (r) => {
    const path = new URL(r.request().url()).pathname.slice(1);
    if (path === 'course')
      return r.fulfill({
        contentType: 'text/html',
        body: `<!doctype html><title>LMS</title><style>body{margin:0}iframe{border:0;width:100vw;height:100vh}</style><script>
          const READS = ['cmi.core.student_name', 'cmi.core.lesson_status', 'cmi.suspend_data'];
          const cmi = ${JSON.stringify(cmi)}, wrongs = [];
          let open = false;
          window.record = () => ({ cmi, wrongs, open });
          window.API = {
            LMSInitialize() { if (open) wrongs.push('two starts'); open = true; return 'true'; },
            LMSFinish() { if (!open) wrongs.push('end without start'); open = false; return 'true'; },
            LMSGetValue(k) { if (!open || !READS.includes(k)) wrongs.push('read ' + k); return cmi[k] ?? ''; },
            LMSSetValue(k, v) {
              if (!open) wrongs.push('write while closed ' + k);
              if (typeof v !== 'string') wrongs.push('not text ' + k);
              if (k === 'cmi.suspend_data' && v.length > 4096) wrongs.push('too long ' + v.length);
              if (k === 'cmi.core.lesson_status' && !['passed','completed','failed','incomplete','browsed'].includes(v)) wrongs.push('status ' + v);
              cmi[k] = v; return 'true';
            },
            LMSCommit() { return 'true'; }, LMSGetLastError() { return '0'; }, LMSGetErrorString() { return ''; }, LMSGetDiagnostic() { return ''; },
          };
        </script><iframe title="Course" src="package/${module}.html"></iframe>`,
      });
    const file = packages[language][path.replace('package/', '')];
    return file ? r.fulfill({ contentType: TYPES[path.split('.').pop()!] ?? 'application/octet-stream', body: Buffer.from(file) }) : r.fulfill({ status: 404, body: '' });
  });
  await page.goto('https://lms.test/course');
}
type Received = { cmi: Record<string, string>; wrongs: string[]; open: boolean };
const record = (page: Page) => page.evaluate(() => (window as unknown as { record(): Received }).record());

// People’s grades hang from these names: if one changed, a platform would lose what its students have done.
const PAGES = ['proceso', 'modelos', 'agilidad', 'requisitos', 'diseno', 'construccion', 'pruebas', 'despliegue', 'mantenimiento', 'gestion'];

for (const language of ['en', 'es'] as const)
  test(`the manifest names files that exist and leaves none out (${language})`, async ({ page }) => {
    const zip = packages[language];
    const { error, hrefs, marks, titles, pages } = await page.evaluate((t) => {
      const d = new DOMParser().parseFromString(t, 'text/xml');
      return {
        error: d.querySelector('parsererror')?.textContent ?? '',
        hrefs: [...d.querySelectorAll('file')].map((f) => f.getAttribute('href')!),
        marks: [...d.getElementsByTagName('adlcp:masteryscore')].map((n) => n.textContent),
        titles: [...d.querySelectorAll('item > title')].map((n) => n.textContent),
        pages: [...d.querySelectorAll('item')].map((i) => [i.getAttribute('identifier'), i.getAttribute('identifierref')]),
      };
    }, strFromU8(zip['imsmanifest.xml']!));
    expect(error).toBe('');
    expect(hrefs.sort()).toEqual(Object.keys(zip).filter((a) => a !== 'imsmanifest.xml').sort());
    expect(marks).toEqual(index.map(() => '60'));
    expect(titles).toEqual(courses[language].index.map((m) => `${m.number}. ${m.title}`));
    expect(pages).toEqual(PAGES.map((p) => [`item-${p}`, `pagina-${p}`]));
  });

test('the platform receives the progress and the grade, and on coming back you go on where you were', async ({ page }) => {
  test.setTimeout(60_000);
  const errors = watch(page);
  const s = { ...newState('en'), lessons: lessons('design-b', 'design-a') };
  await openInPlatform(page, 'en', 'diseno', { 'cmi.core.student_name': 'Rojas, Ana', 'cmi.core.lesson_status': 'incomplete', 'cmi.suspend_data': serializeLms(s) });
  const frame = () => page.frames()[1]!;
  await expect(frame().getByRole('heading', { level: 1 })).toHaveText('Design');
  await frame().getByRole('link', { name: 'Take the exam' }).click();
  await frame().getByRole('button', { name: 'Start the exam' }).click();
  const respond = async (from: number, to: number) => {
    for (let i = from; i < to; i++) {
      await expect(frame().getByRole('button', { name: `Question ${i + 1}, not answered` })).toHaveAttribute('aria-current', 'step');
      await answer(frame() as unknown as Page, i > 0);
      await frame().locator('.session-footer').getByRole('button', { name: i < 9 ? 'Next' : 'Hand in' }).click();
    }
  };
  await respond(0, 4);
  // The platform is closed halfway through the exam and opened again.
  const before = await record(page);
  expect(before.wrongs).toEqual([]);
  await page.unrouteAll();
  await openInPlatform(page, 'en', 'diseno', before.cmi);
  await frame().getByRole('link', { name: 'Resume the exam' }).click();
  await respond(4, 10);
  await frame().getByRole('dialog').getByRole('button', { name: 'Hand in' }).click();
  await expect(frame().getByRole('heading', { level: 1 })).toHaveText('Passed with 90%');
  const { cmi, wrongs } = await record(page);
  expect(wrongs).toEqual([]);
  expect(cmi).toMatchObject({ 'cmi.core.score.raw': '90', 'cmi.core.score.min': '0', 'cmi.core.score.max': '100', 'cmi.core.lesson_status': 'passed' });
  expect(await page.evaluate(() => Object.keys(localStorage))).toEqual([]);
  expect(errors).toEqual([]);
});

test('a first visit speaks the language of the package, greets by name, and says goodbye to the platform on leaving', async ({ page }) => {
  // The browser of this test is in English, and the package is the Spanish one.
  await openInPlatform(page, 'es', 'pruebas', { 'cmi.core.student_name': 'Rojas, Ana', 'cmi.core.lesson_status': 'not attempted' });
  const frame = page.frames()[1]!;
  await expect(frame.getByRole('heading', { level: 1 })).toHaveText('Pruebas');
  await frame.getByRole('link', { name: 'Progreso' }).click();
  await expect(frame.getByRole('heading', { level: 1 })).toHaveText('El progreso de Ana Rojas');
  await page.evaluate(() => document.querySelector('iframe')!.remove());
  const { cmi, wrongs, open } = await record(page);
  expect(wrongs).toEqual([]);
  expect(open).toBe(false);
  expect(cmi).toMatchObject({ 'cmi.core.exit': 'suspend', 'cmi.core.lesson_status': 'incomplete' });
});

test('a student can choose the other language, and the platform remembers it', async ({ page }) => {
  await openInPlatform(page, 'es', 'pruebas', { 'cmi.core.student_name': '', 'cmi.core.lesson_status': 'incomplete', 'cmi.suspend_data': serializeLms({ ...newState(), ...inLanguage('es'), points: 40 }) });
  const frame = () => page.frames()[1]!;
  await frame().getByRole('link', { name: 'Ajustes' }).click();
  await frame().getByText('English', { exact: true }).click();
  await expect(frame().getByRole('heading', { level: 1 })).toHaveText('Settings');
  const { cmi, wrongs } = await record(page);
  expect(wrongs).toEqual([]);
  expect(deserialize(cmi['cmi.suspend_data']!)).toMatchObject({ points: 40, settings: { language: 'en' } });
  await page.unrouteAll();
  await openInPlatform(page, 'es', 'pruebas', cmi);
  await expect(frame().getByRole('heading', { level: 1 })).toHaveText('Testing');
});
