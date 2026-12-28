import { expect, test, type Page } from '@playwright/test';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { strFromU8, unzipSync } from 'fflate';
import { contestar, curso, lecciones, vigilar } from './ayudas.ts';
import { estadoNuevo } from '../../src/nucleo/estado.ts';

test.skip(!!process.env.PUBLICADO, 'Usa el paquete recién armado');
const RAIZ = `${import.meta.dirname}/../..`;
let zip: Record<string, Uint8Array>;
test.beforeAll(({}, info) => {
  const salida = info.outputPath('scorm.zip');
  execFileSync(process.execPath, ['herramientas/scorm.ts', salida], { cwd: RAIZ });
  zip = unzipSync(readFileSync(salida));
});

const TIPOS: Record<string, string> = { html: 'text/html', js: 'text/javascript', svg: 'image/svg+xml', woff2: 'font/woff2' };

/** Un aula mínima que cumple lo que SCORM 1.2 pide y apunta todo lo que recibe. No declara UTF-8, como algunas aulas viejas. */
async function abrirEnAula(page: Page, modulo: string, cmi: Record<string, string>): Promise<void> {
  await page.route('https://aula.prueba/**', (r) => {
    const ruta = new URL(r.request().url()).pathname.slice(1);
    if (ruta === 'curso')
      return r.fulfill({
        contentType: 'text/html',
        body: `<!doctype html><title>Aula</title><style>body{margin:0}iframe{border:0;width:100vw;height:100vh}</style><script>
          const LEE = ['cmi.core.student_name', 'cmi.core.lesson_status', 'cmi.suspend_data'];
          const cmi = ${JSON.stringify(cmi)}, malos = [];
          let abierta = false;
          window.registro = () => ({ cmi, malos, abierta });
          window.API = {
            LMSInitialize() { if (abierta) malos.push('dos inicios'); abierta = true; return 'true'; },
            LMSFinish() { if (!abierta) malos.push('fin sin inicio'); abierta = false; return 'true'; },
            LMSGetValue(k) { if (!abierta || !LEE.includes(k)) malos.push('leer ' + k); return cmi[k] ?? ''; },
            LMSSetValue(k, v) {
              if (!abierta) malos.push('escribir cerrada ' + k);
              if (typeof v !== 'string') malos.push('no es texto ' + k);
              if (k === 'cmi.suspend_data' && v.length > 4096) malos.push('muy largo ' + v.length);
              if (k === 'cmi.core.lesson_status' && !['passed','completed','failed','incomplete','browsed'].includes(v)) malos.push('estado ' + v);
              cmi[k] = v; return 'true';
            },
            LMSCommit() { return 'true'; }, LMSGetLastError() { return '0'; }, LMSGetErrorString() { return ''; }, LMSGetDiagnostic() { return ''; },
          };
        </script><iframe title="Curso" src="paquete/${modulo}.html"></iframe>`,
      });
    const archivo = zip[ruta.replace('paquete/', '')];
    return archivo ? r.fulfill({ contentType: TIPOS[ruta.split('.').pop()!] ?? 'application/octet-stream', body: Buffer.from(archivo) }) : r.fulfill({ status: 404, body: '' });
  });
  await page.goto('https://aula.prueba/curso');
}
type Registro = { cmi: Record<string, string>; malos: string[]; abierta: boolean };
const registro = (page: Page) => page.evaluate(() => (window as unknown as { registro(): Registro }).registro());

test('el manifiesto nombra archivos que existen y no deja ninguno por fuera', async ({ page }) => {
  const texto = strFromU8(zip['imsmanifest.xml']!);
  const { error, hrefs, notas } = await page.evaluate((t) => {
    const d = new DOMParser().parseFromString(t, 'text/xml');
    return {
      error: d.querySelector('parsererror')?.textContent ?? '',
      hrefs: [...d.querySelectorAll('file')].map((f) => f.getAttribute('href')!),
      notas: [...d.getElementsByTagName('adlcp:masteryscore')].map((n) => n.textContent),
    };
  }, texto);
  expect(error).toBe('');
  expect(hrefs.sort()).toEqual(Object.keys(zip).filter((a) => a !== 'imsmanifest.xml').sort());
  expect(notas).toEqual(curso.indice.map(() => '60'));
});

test('el aula recibe el avance y la nota, y al volver se sigue donde iba', async ({ page }) => {
  test.setTimeout(60_000);
  const errores = vigilar(page);
  const e = { ...estadoNuevo(), lecciones: lecciones('diseno-b', 'diseno-a') };
  await abrirEnAula(page, 'diseno', { 'cmi.core.student_name': 'Rojas, Ana', 'cmi.core.lesson_status': 'incomplete', 'cmi.suspend_data': JSON.stringify(e) });
  const marco = () => page.frames()[1]!;
  await expect(marco().getByRole('heading', { level: 1 })).toHaveText('Diseño');
  await marco().getByRole('link', { name: 'Presentar el examen' }).click();
  await marco().getByRole('button', { name: 'Empezar el examen' }).click();
  const responder = async (desde: number, hasta: number) => {
    for (let i = desde; i < hasta; i++) {
      await expect(marco().getByRole('button', { name: `Pregunta ${i + 1}, sin responder` })).toHaveAttribute('aria-current', 'step');
      await contestar(marco() as unknown as Page, i > 0);
      await marco().locator('.ronda-pie').getByRole('button', { name: i < 9 ? 'Siguiente' : 'Entregar' }).click();
    }
  };
  await responder(0, 4);
  // Se cierra el aula a mitad del examen y se vuelve a entrar.
  const antes = await registro(page);
  expect(antes.malos).toEqual([]);
  await page.unrouteAll();
  await abrirEnAula(page, 'diseno', antes.cmi);
  await marco().getByRole('link', { name: 'Retomar el examen' }).click();
  await responder(4, 10);
  await marco().getByRole('dialog').getByRole('button', { name: 'Entregar' }).click();
  await expect(marco().getByRole('heading', { level: 1 })).toHaveText('Aprobado con 90 %');
  const { cmi, malos } = await registro(page);
  expect(malos).toEqual([]);
  expect(cmi).toMatchObject({ 'cmi.core.score.raw': '90', 'cmi.core.score.min': '0', 'cmi.core.score.max': '100', 'cmi.core.lesson_status': 'passed' });
  expect(await page.evaluate(() => Object.keys(localStorage))).toEqual([]);
  expect(errores).toEqual([]);
});

test('una visita nueva saluda por el nombre y al salir se despide del aula', async ({ page }) => {
  await abrirEnAula(page, 'pruebas', { 'cmi.core.student_name': 'Rojas, Ana', 'cmi.core.lesson_status': 'not attempted' });
  const marco = page.frames()[1]!;
  await marco.getByRole('link', { name: 'Progreso' }).click();
  await expect(marco.getByRole('heading', { level: 1 })).toHaveText('El progreso de Ana Rojas');
  await page.evaluate(() => document.querySelector('iframe')!.remove());
  const { cmi, malos, abierta } = await registro(page);
  expect(malos).toEqual([]);
  expect(abierta).toBe(false);
  expect(cmi).toMatchObject({ 'cmi.core.exit': 'suspend', 'cmi.core.lesson_status': 'incomplete' });
});
