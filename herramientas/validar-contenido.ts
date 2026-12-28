import { leerContenido } from './contenido.ts';

const c = leerContenido(new URL('..', import.meta.url).pathname);
const preguntas = c.modulos.flatMap((m) => m.lecciones.flatMap((l) => l.preguntas));
const porTipo = Object.entries(Object.groupBy(preguntas, (p) => p.tipo)).map(([t, l]) => `${t} ${l!.length}`);
for (const a of c.avisos) console.warn(`Aviso: ${a}`);
for (const e of c.errores) console.error(`Error: ${e}`);
console.log(`${c.indice.length} módulos, ${c.indice.length * 2} lecciones, ${preguntas.length} preguntas (${porTipo.join(', ')}), ${c.glosario.length} términos.`);
process.exit(c.errores.length ? 1 : 0);
