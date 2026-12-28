/**
 * Toma las capturas del README y la imagen que aparece al compartir el enlace.
 * Uso: npm run build && npm run preview (en otra terminal) && node herramientas/capturas.ts
 */
import { mkdirSync } from 'node:fs';
import { chromium, devices, type BrowserContextOptions, type Page } from '@playwright/test';
import { leerContenido } from './contenido.ts';
import { estadoNuevo } from '../src/nucleo/estado.ts';
import { diaDe } from '../src/nucleo/tiempo.ts';

const RAIZ = `${import.meta.dirname}/..`;
const { indice } = leerContenido(RAIZ);
const hoy = diaDe(Date.now());
mkdirSync(`${RAIZ}/capturas`, { recursive: true });

/** Un curso a medio camino, inventado para que las capturas muestren cada estado. */
const ejemplo = (tema: 'claro' | 'oscuro') => ({
  ...estadoNuevo(),
  puntos: 1180,
  lecciones: Object.fromEntries(indice.slice(0, 5).flatMap((m, i) => m.lecciones.slice(0, i < 3 ? 2 : i < 4 ? 1 : 0).map((l) => [l.id, { leida: 1, hecha: 1, mejor: 90 }]))),
  examenes: Object.fromEntries(indice.slice(0, 2).map((m) => [m.id, { mejor: 90, intentos: 1, ultimo: 90, aprobado: 1 }])),
  preguntas: Object.fromEntries(indice.slice(0, 4).flatMap((m, n) => m.lecciones.flatMap((l) => l.preguntas.map((id, i) => [id, { a: 1, f: (i * 7 + n) % 5 === 0 ? 1 : 0, caja: 1, toca: hoy + 2, u: 1 }])))),
  dias: Object.fromEntries([70, 120, 60, 0, 150, 90, 40].map((p, i) => [hoy - 6 + i, { p, a: p / 10, f: Math.round(p / 60) }])),
  ajustes: { ...estadoNuevo().ajustes, tema },
});

const navegador = await chromium.launch();
async function abrir(ruta: string, tema: 'claro' | 'oscuro', o: BrowserContextOptions): Promise<Page> {
  const c = await navegador.newContext({ ...o, locale: 'es-CO', serviceWorkers: 'block' });
  await c.addInitScript((t) => localStorage.setItem('eduloop', t), JSON.stringify(ejemplo(tema)));
  const p = await c.newPage();
  await p.goto(`http://localhost:4173/${ruta}`);
  await p.locator('main h1, main #enunciado').first().waitFor();
  await p.evaluate(() => document.fonts.ready);
  await p.waitForTimeout(700);
  return p;
}
const pc = { viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1.5 };
const cel = { ...devices['Pixel 7'], viewport: { width: 412, height: 860 }, deviceScaleFactor: 2 };

await (await abrir('', 'claro', pc)).screenshot({ path: `${RAIZ}/capturas/pista.png` });
await (await abrir('', 'oscuro', cel)).screenshot({ path: `${RAIZ}/capturas/celular-pista.png` });
await (await abrir('#/leer/diseno-b', 'claro', cel)).screenshot({ path: `${RAIZ}/capturas/celular-leccion.png` });
{
  const p = await abrir('#/practicar/requisitos-a', 'claro', cel);
  await p.screenshot({ path: `${RAIZ}/capturas/celular-ejercicio.png` });
}
await (await abrir('#/progreso', 'claro', cel)).screenshot({ path: `${RAIZ}/capturas/celular-progreso.png` });

const portada = await abrir('', 'claro', { viewport: { width: 1200, height: 630 } });
await portada.addStyleTag({ content: '.menu,.contadores,.centro .boton,.centro p,.hoja{display:none!important}.velodromo{padding-top:1.5rem}.filas,main h2{display:none}html,body{background:var(--velodromo)!important}.centro h1{font-size:3rem}' });
await portada.evaluate(() => (document.querySelector('.centro h1')!.textContent = 'El ciclo de vida del software'));
await portada.screenshot({ path: `${RAIZ}/public/portada.png` });
await navegador.close();
