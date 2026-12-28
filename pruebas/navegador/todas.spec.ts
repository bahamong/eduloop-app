import { expect, test } from '@playwright/test';
import { abrirCon, contestar, curso, todas } from './ayudas.ts';

const ids = curso.modulos.flatMap((m) => m.lecciones.flatMap((l) => l.preguntas.map((p) => p.id)));
const PARTES = 4;
const tramo = Math.ceil(ids.length / PARTES);

// Cada pregunta del curso, contestada en pantalla como lo haría una persona.
for (let n = 0; n < PARTES; n++)
  test(`todas las preguntas se pueden acertar (${n + 1} de ${PARTES})`, async ({ page }) => {
    test.setTimeout(90_000);
    const cola = ids.slice(n * tramo, (n + 1) * tramo);
    await abrirCon(page, { lecciones: todas(), sesion: { tipo: 'examen', id: 'general', cola, pos: 0, total: cola.length, falladas: [], puntos: 0, respuestas: {}, semilla: 7 + n } }, '#/examen/general');
    for (let i = 0; i < cola.length; i++) {
      await expect(page.getByRole('button', { name: `Pregunta ${i + 1}, sin responder`, exact: true })).toHaveAttribute('aria-current', 'step');
      expect((await contestar(page)).id).toBe(cola[i]);
      await page.locator('.ronda-pie').getByRole('button', { name: i < cola.length - 1 ? 'Siguiente' : 'Entregar' }).click();
    }
    await page.getByRole('dialog').getByRole('button', { name: 'Entregar' }).click();
    await expect(page.locator('.resultado, main').first()).toContainText('100 %');
    await expect(page.locator('.revision details[open]')).toHaveCount(0);
  });
