/** Mide dist/ comprimido y falla si algo pasa de su límite. Uso: npm run build && npm run peso */
import { appendFileSync, readFileSync, readdirSync } from 'node:fs';
import { gzipSync } from 'node:zlib';

const DIST = `${import.meta.dirname}/../dist`;
// GitHub Pages comprime el texto con gzip; la letra ya viene comprimida.
const pesa = (a: string) => {
  const b = readFileSync(`${DIST}/${a}`);
  return (a.endsWith('.woff2') || a.endsWith('.png') ? b.length : gzipSync(b, { level: 6 }).length) / 1024;
};
const suma = (l: string[]) => l.reduce((s, a) => s + pesa(a), 0);

/** Lo que un archivo carga sí o sí, sin contar lo que se baja después con import(). */
function conImportados(a: string, vistos = new Set<string>()): Set<string> {
  if (vistos.has(a)) return vistos;
  vistos.add(a);
  for (const [, b] of readFileSync(`${DIST}/${a}`, 'utf8').matchAll(/(?:from|import)\s*["']\.\/([\w.-]+\.js)["']/g)) conImportados(`recursos/${b}`, vistos);
  return vistos;
}

const html = readFileSync(`${DIST}/index.html`, 'utf8');
const inicial = [...conImportados(/<script type="module"[^>]*src="\.\/([^"]+)"/.exec(html)![1]!)];
const recursos = readdirSync(`${DIST}/recursos`).map((a) => `recursos/${a}`);
const letra = recursos.filter((a) => /archivo-.*woff2$/.test(a));
const modulos = readdirSync(`${DIST}/../contenido`, { withFileTypes: true }).filter((d) => d.isDirectory() && /^\d/.test(d.name)).map((d) => d.name.replace(/^\d+-/, ''));
const mayor = modulos.map((m) => recursos.find((a) => a.startsWith(`recursos/${m}-`))!).sort((a, b) => pesa(b) - pesa(a))[0]!;
const sinConexion = JSON.parse(/const ARCHIVOS = (\[.*?\]);/s.exec(readFileSync(`${DIST}/sw.js`, 'utf8'))![1]!) as string[];

const filas: [string, number, number][] = [
  ['Página con estilos', pesa('index.html'), 14],
  ['Programa inicial', suma(inicial), 32],
  ['Letra', suma(letra), 45],
  ['Primera visita completa', pesa('index.html') + suma(inicial) + suma(letra) + pesa('icono.svg'), 90],
  ['Módulo más pesado', pesa(mayor), 9],
  ['Todo el curso sin conexión', suma(sinConexion.map((a) => (a === './' ? 'index.html' : a))), 260],
];
const kb = (n: number) => `${n.toFixed(1).replace('.', ',')} KB`;
const mal = filas.filter(([, v, tope]) => v > tope);
for (const [n, v, tope] of filas) console.log(`${v > tope ? 'PASA' : 'bien'}  ${n.padEnd(28)} ${kb(v).padStart(9)} de ${kb(tope)}`);
if (process.env.GITHUB_STEP_SUMMARY)
  appendFileSync(process.env.GITHUB_STEP_SUMMARY, `| Peso comprimido | Mide | Límite |\n|---|---|---|\n${filas.map(([n, v, t]) => `| ${n} | ${kb(v)} | ${kb(t)} |`).join('\n')}\n`);
if (mal.length) {
  console.error(`\nSe pasó del límite: ${mal.map(([n]) => n.toLowerCase()).join(', ')}. Quita peso o carga eso más tarde.`);
  process.exit(1);
}
