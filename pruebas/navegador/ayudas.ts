import { expect, type Page } from '@playwright/test';
import { leerContenido, sinHtml } from '../../herramientas/contenido.ts';
import { estadoNuevo, type Estado } from '../../src/nucleo/estado.ts';
import type { Pregunta } from '../../src/nucleo/tipos.ts';

export const curso = leerContenido(`${import.meta.dirname}/../..`);
const limpio = (t: string) => sinHtml(t.replace('___', '')).replace(/\s+/g, ' ').trim();
const banco = new Map(curso.modulos.flatMap((m) => m.lecciones.flatMap((l) => l.preguntas)).map((p) => [limpio(p.enunciado), p]));
const exacto = (t: string) => new RegExp(`^\\s*${t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\s*$`);

/** Falla si la página escribe un error en la consola o se rompe. */
export function vigilar(page: Page): string[] {
  const errores: string[] = [];
  page.on('pageerror', (e) => errores.push(String(e)));
  page.on('console', (m) => m.type() === 'error' && errores.push(m.text()));
  return errores;
}

/** Abre la app con un progreso ya guardado. */
export async function abrirCon(page: Page, cambios: Partial<Estado>, ruta = ''): Promise<void> {
  const e = { ...estadoNuevo(), ...cambios };
  await page.addInitScript((t) => {
    if (!sessionStorage.getItem('puesto')) {
      localStorage.setItem('eduloop', t);
      sessionStorage.setItem('puesto', '1');
    }
  }, JSON.stringify(e));
  await page.goto(`./${ruta}`);
}
export const guardado = (page: Page): Promise<Estado> => page.evaluate(() => JSON.parse(localStorage.getItem('eduloop')!));

export const lecciones = (...ids: string[]): Estado['lecciones'] => Object.fromEntries(ids.map((id) => [id, { leida: 1, hecha: 1, mejor: 100 }]));
export const todasBasicas = () => lecciones(...curso.indice.map((m) => m.lecciones[0].id));
export const todas = () => lecciones(...curso.indice.flatMap((m) => m.lecciones.map((l) => l.id)));

export async function preguntaActual(page: Page): Promise<Pregunta> {
  const t = (await page.locator('#enunciado').innerText()).replace(/\s+/g, ' ').trim();
  const directa = banco.get(t);
  if (directa) return directa;
  // innerText puede poner un espacio junto al hueco; se compara sin espacios.
  const p = [...banco].find(([k]) => k.replace(/\s/g, '') === t.replace(/\s/g, ''))?.[1];
  if (!p) throw new Error(`No encuentro la pregunta «${t}»`);
  return p;
}

/** Contesta la pregunta que está en pantalla, como lo haría una persona. */
export async function contestar(page: Page, bien = true): Promise<Pregunta> {
  const p = await preguntaActual(page);
  switch (p.tipo) {
    case 'opcion': {
      const texto = limpio(p.opciones[bien ? p.correcta : (p.correcta + 1) % p.opciones.length]!);
      await page.locator('.opcion').filter({ has: page.locator('span').getByText(texto, { exact: true }) }).click();
      break;
    }
    case 'completar':
      await page.locator('.escribir input').fill(bien ? p.respuestas[0]! : 'nada de eso');
      break;
    case 'calcular':
      await page.locator('.escribir input').fill(bien ? String(p.valor).replace('.', ',') : '-1');
      break;
    case 'ordenar': {
      const filas = page.locator('.ordenar li');
      const leer = () => filas.evaluateAll((l) => l.map((x) => x.querySelector('.asa > span:not(.puesto)')!.textContent!.replace(/\s+/g, ' ').trim()));
      if (!bien) {
        await filas.nth(0).getByRole('button', { name: /^Bajar/ }).click();
        if ((await leer()).every((t, i) => t === limpio(p.pasos[i]!))) await filas.nth(0).getByRole('button', { name: /^Bajar/ }).click();
        break;
      }
      for (let i = 0; i < p.pasos.length; i++)
        for (let j = (await leer()).indexOf(limpio(p.pasos[i]!)); j > i; j--) await filas.nth(j).getByRole('button', { name: /^Subir/ }).click();
      break;
    }
    case 'conectar': {
      const [izq, der] = [page.getByRole('group', { name: 'Elementos' }), page.getByRole('group', { name: 'Parejas' })];
      const n = p.pares.length;
      for (let i = 0; i < n; i++) {
        await izq.getByRole('button').nth(i).click();
        const texto = limpio(p.pares[bien ? i : (i + 1) % n]![1]);
        await der.getByRole('button').filter({ has: page.locator('span').getByText(texto, { exact: true }) }).click();
      }
      break;
    }
    case 'clasificar':
      for (const [i, g] of p.grupos.entries())
        for (const item of g.items)
          await page
            .locator('.clasificar fieldset')
            .filter({ has: page.locator('legend').getByText(limpio(item), { exact: true }) })
            .locator('label')
            .filter({ hasText: exacto(limpio(p.grupos[bien ? i : (i + 1) % p.grupos.length]!.nombre)) })
            .click();
  }
  return p;
}

/** Hace una práctica de principio a fin. Falla una vez las preguntas indicadas por posición. */
export async function terminarPractica(page: Page, fallar: number[] = []): Promise<void> {
  await expect(page.locator('#enunciado')).toBeVisible();
  for (let i = 0; i < 30; i++) {
    if (await page.locator('.resultado').isVisible()) return;
    await contestar(page, !fallar.includes(i));
    await page.getByRole('button', { name: 'Comprobar', exact: true }).click();
    await expect(page.locator('.correccion h2')).toContainText(fallar.includes(i) ? 'No es correcto' : 'Correcto');
    await page.getByRole('button', { name: 'Continuar' }).click();
    await expect(page.locator('.correccion')).toHaveCount(0);
  }
  throw new Error('La práctica no terminó');
}

/** Lista lo que se sale por la derecha, para que el fallo diga qué arreglar. */
export async function sinDesborde(page: Page, donde: string): Promise<void> {
  const fuera = await page.evaluate(() => {
    const ancho = document.documentElement.clientWidth;
    if (document.documentElement.scrollWidth <= ancho) return [];
    const l = [...document.querySelectorAll('body *')].filter((x) => x.getBoundingClientRect().right > ancho + 0.5 && !x.closest('.saltar, .tabla, pre'));
    return [`+${document.documentElement.scrollWidth - ancho} px`, ...l.slice(-4).map((x) => `${x.tagName}.${x.className} «${x.textContent!.slice(0, 30)}»`)];
  });
  expect(fuera, `${donde}: la página no debe moverse hacia los lados`).toEqual([]);
}
