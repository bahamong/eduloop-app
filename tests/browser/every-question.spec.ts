import { expect, test } from '@playwright/test';
import { all, answer, inLanguage, index, openWith } from './helpers.ts';

const ids = index.flatMap((m) => m.lessons.flatMap((l) => l.questions));
const PARTS = 4;
const size = Math.ceil(ids.length / PARTS);
const WORDS = {
  en: { question: (n: number) => `Question ${n}, not answered`, next: 'Next', handIn: 'Hand in', perfect: 'Passed with 100%' },
  es: { question: (n: number) => `Pregunta ${n}, sin responder`, next: 'Siguiente', handIn: 'Entregar', perfect: 'Aprobado con 100 %' },
};

// Every question of the course, in both languages, answered on screen as a person would.
for (const language of ['en', 'es'] as const)
  for (let n = 0; n < PARTS; n++)
    test(`every question can be answered right (${language}, ${n + 1} of ${PARTS})`, async ({ page }) => {
      test.setTimeout(90_000);
      const w = WORDS[language];
      const queue = ids.slice(n * size, (n + 1) * size);
      await openWith(page, { ...inLanguage(language), lessons: all(), session: { type: 'exam', id: 'general', queue, pos: 0, total: queue.length, missed: [], points: 0, answers: {}, seed: 7 + n } }, '#/exam/general');
      for (let i = 0; i < queue.length; i++) {
        await expect(page.getByRole('button', { name: w.question(i + 1), exact: true })).toHaveAttribute('aria-current', 'step');
        expect((await answer(page)).id).toBe(queue[i]);
        await page.locator('.session-footer').getByRole('button', { name: i < queue.length - 1 ? w.next : w.handIn }).click();
      }
      await page.getByRole('dialog').getByRole('button', { name: w.handIn }).click();
      await expect(page.getByRole('heading', { level: 1 })).toHaveText(w.perfect);
      await expect(page.locator('.corrections details[open]')).toHaveCount(0);
    });
