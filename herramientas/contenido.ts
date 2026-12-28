/**
 * Lee la carpeta `contenido/`, la valida y la convierte en los datos que usa la app.
 * El formato está explicado en `contenido/LEEME.md`.
 */
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { Marked } from 'marked';
import { parse as leerYaml } from 'yaml';
import type { Fuente, LeccionCompleta, ModuloCompleto, ModuloIndice, Nivel, Pregunta, Termino } from '../src/nucleo/tipos.ts';
import { corregir, normalizar, solucion } from '../src/nucleo/corregir.ts';

export interface Contenido {
  indice: ModuloIndice[];
  modulos: ModuloCompleto[];
  glosario: Termino[];
  errores: string[];
  avisos: string[];
}

const marcado = new Marked({ gfm: true });
const enLinea = (t: string) => marcado.parseInline(escapar(t)) as string;
const escapar = (t: string) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
export const sinHtml = (t: string) =>
  t.replace(/<[^>]+>/g, '').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&');

function partir(bruto: string, archivo: string): { cabeza: Record<string, unknown>; texto: string; practica: string } {
  const m = bruto.replace(/\r\n/g, '\n').match(/^---\n([\s\S]*?)\n---\n([\s\S]*?)\n=== práctica ===\n([\s\S]*)$/);
  if (!m) throw new Error(`${archivo}: falta la cabecera entre --- o la línea "=== práctica ==="`);
  return { cabeza: leerYaml(m[1]!) as Record<string, unknown>, texto: m[2]!, practica: m[3]! };
}

function compilarTexto(texto: string, dirDiagramas: string, falla: (t: string) => void): string {
  const bloques: string[] = [];
  const guardar = (html: string) => `\n\n<x-bloque data-n="${bloques.push(html) - 1}"></x-bloque>\n\n`;
  const conBloques = texto.replace(/^::: (\w+) (.+)\n([\s\S]*?)\n:::$/gm, (_, tipo: string, dato: string, dentro: string) => {
    if (tipo === 'caso')
      return guardar(`<aside class="caso"><h3>${enLinea(dato)}</h3>${marcado.parse(dentro)}</aside>`);
    if (tipo === 'diagrama') {
      const ruta = join(dirDiagramas, `${dato.trim()}.svg`);
      if (!existsSync(ruta)) {
        falla(`no existe el diagrama "${dato.trim()}"`);
        return '';
      }
      const svg = readFileSync(ruta, 'utf8').replace(/<!--[\s\S]*?-->/g, '').replace(/>\s+</g, '><').trim();
      return guardar(`<figure class="diagrama">${svg.replace('<svg', '<svg aria-hidden="true" focusable="false"')}<figcaption>${enLinea(dentro.trim())}</figcaption></figure>`);
    }
    falla(`bloque desconocido ":::${tipo}"`);
    return '';
  });
  return (marcado.parse(conBloques) as string)
    .replace(/<x-bloque data-n="(\d+)"><\/x-bloque>/g, (_, n: string) => bloques[Number(n)]!)
    .replace(/<table>/g, '<div class="tabla" tabindex="0"><table>')
    .replace(/<\/table>/g, '</table></div>')
    .replace(/>\n+</g, '><')
    .trim();
}

function compilarPregunta(bloque: string, leccion: string): Pregunta {
  const lineas = bloque.split('\n').map((l) => l.trim()).filter(Boolean);
  const cab = lineas[0]!.match(/^\?(\d+) (\w+): (.+)$/);
  if (!cab) throw new Error(`no entiendo "${lineas[0]}"`);
  const [, n, tipo, enunciado] = cab as unknown as [string, string, string, string];
  const con = (signo: string) => lineas.slice(1).filter((l) => l.startsWith(signo)).map((l) => l.slice(signo.length).trim());
  const explicacion = con('! ')[0];
  if (!explicacion) throw new Error('falta la explicación (línea que empieza por "!")');
  const base = { id: `${leccion}.${n}`, enunciado: enLinea(enunciado), explicacion: enLinea(explicacion) };
  const pista = con('~ ')[0] ?? '';
  const una = (l: string[], que: string) => {
    if (l.length !== 1) throw new Error(`debe tener exactamente una ${que}`);
    return l[0]!;
  };
  switch (tipo) {
    case 'opcion': {
      const op = lineas.slice(1).filter((l) => /^[-*] /.test(l));
      const buenas = op.filter((l) => l.startsWith('* '));
      if (buenas.length !== 1) throw new Error('debe tener exactamente una opción correcta (*)');
      if (op.length < 3 || op.length > 4) throw new Error('debe tener 3 o 4 opciones');
      return { ...base, tipo, opciones: op.map((l) => enLinea(l.slice(2))), correcta: op.indexOf(buenas[0]!) };
    }
    case 'ordenar': {
      const pasos = lineas.slice(1).filter((l) => /^\d+\. /.test(l)).map((l) => enLinea(l.replace(/^\d+\. /, '')));
      if (pasos.length < 3 || pasos.length > 6) throw new Error('debe tener de 3 a 6 pasos');
      return { ...base, tipo, pasos };
    }
    case 'conectar': {
      const pares = con('- ').map((l) => l.split(' => ').map((t) => enLinea(t.trim())) as [string, string]);
      if (pares.length < 3 || pares.length > 5 || pares.some((p) => p.length !== 2)) throw new Error('debe tener de 3 a 5 pares "a => b"');
      return { ...base, tipo, pares };
    }
    case 'completar': {
      if ((enunciado.match(/___/g) ?? []).length !== 1) throw new Error('el enunciado debe tener un solo ___');
      return { ...base, tipo, respuestas: una(con('= '), 'línea de respuestas').split('|').map((t) => t.trim()), pista };
    }
    case 'clasificar': {
      const grupos = con('# ').map((l) => {
        const i = l.indexOf(':');
        return { nombre: enLinea(l.slice(0, i).trim()), items: l.slice(i + 1).split('|').map((t) => enLinea(t.trim())) };
      });
      const total = grupos.reduce((s, g) => s + g.items.length, 0);
      if (grupos.length < 2 || grupos.length > 4 || total < 4 || total > 8) throw new Error('debe tener de 2 a 4 grupos y de 4 a 8 elementos');
      return { ...base, tipo, grupos };
    }
    case 'calcular': {
      const m = una(con('= '), 'respuesta').match(/^(-?\d+(?:\.\d+)?)\s*(.*)$/);
      if (!m) throw new Error('la respuesta debe ser un número');
      return { ...base, tipo, valor: Number(m[1]), unidad: m[2]!, pista };
    }
    default:
      throw new Error(`tipo desconocido "${tipo}"`);
  }
}

export function leerContenido(raiz: string): Contenido {
  const dir = join(raiz, 'contenido');
  const errores: string[] = [];
  const avisos: string[] = [];
  const fuentes = leerYaml(readFileSync(join(dir, 'fuentes.yml'), 'utf8')) as Record<string, { texto: string; url?: string }>;
  const usadas = new Set<string>();
  const indice: ModuloIndice[] = [];
  const modulos: ModuloCompleto[] = [];
  const carpetas = readdirSync(dir, { withFileTypes: true }).filter((d) => d.isDirectory() && /^\d\d-/.test(d.name)).map((d) => d.name).sort();
  let largas = 0;
  let deOpcion = 0;

  carpetas.forEach((carpeta, i) => {
    const id = carpeta.slice(3);
    const meta = leerYaml(readFileSync(join(dir, carpeta, 'modulo.yml'), 'utf8')) as Pick<ModuloIndice, 'titulo' | 'corto' | 'descripcion' | 'objetivos'>;
    if (Number(carpeta.slice(0, 2)) !== i + 1) errores.push(`${carpeta}: la numeración de las carpetas tiene un salto`);
    if (!meta.titulo || !meta.corto || !meta.descripcion || !(meta.objetivos?.length >= 3)) errores.push(`${carpeta}/modulo.yml: faltan datos o hay menos de 3 objetivos`);
    if (meta.corto?.length > 14) errores.push(`${carpeta}/modulo.yml: "corto" no cabe en la pista (máximo 14 letras)`);
    const lecciones: LeccionCompleta[] = [];
    const entradas = (['basico', 'avanzado'] as Nivel[]).map((nivel) => {
      const archivo = `${carpeta}/${nivel}.md`;
      const falla = (t: string) => errores.push(`${archivo}: ${t}`);
      const lid = `${id}-${nivel === 'basico' ? 'b' : 'a'}`;
      const { cabeza, texto, practica } = partir(readFileSync(join(dir, archivo), 'utf8'), archivo);
      const preguntas: Pregunta[] = [];
      for (const bloque of practica.split(/\n(?=\?)/).map((b) => b.trim()).filter(Boolean)) {
        try {
          const p = compilarPregunta(bloque, lid);
          if (preguntas.some((q) => q.id === p.id)) throw new Error(`se repite el número ${p.id}`);
          if (!corregir(p, solucion(p)).bien) throw new Error('su propia solución no se da por buena');
          for (const lista of p.tipo === 'opcion' ? [p.opciones] : p.tipo === 'ordenar' ? [p.pasos] : p.tipo === 'conectar' ? [p.pares.map((x) => x[0]), p.pares.map((x) => x[1])] : p.tipo === 'clasificar' ? [p.grupos.flatMap((g) => g.items)] : [])
            if (new Set(lista.map((t) => normalizar(sinHtml(t)))).size !== lista.length) throw new Error('hay textos repetidos');
          if ((p.tipo === 'completar' || p.tipo === 'calcular') && !p.pista) throw new Error('falta la pista (línea que empieza por "~")');
          if (p.tipo === 'opcion') {
            deOpcion++;
            const largo = p.opciones.map((o) => sinHtml(o).length);
            if (largo.every((l, k) => k === p.correcta || l < largo[p.correcta]! * 0.95)) largas++;
          }
          preguntas.push(p);
        } catch (e) {
          falla(`pregunta "${bloque.split('\n')[0]!.slice(0, 60)}": ${(e as Error).message}`);
        }
      }
      if (preguntas.length < 7) falla(`tiene ${preguntas.length} preguntas y el mínimo es 7`);
      if (new Set(preguntas.map((p) => p.tipo)).size < 4) falla('usa menos de 4 tipos de ejercicio');
      const ids = (cabeza.fuentes as string[] | undefined) ?? [];
      if (!ids.length) falla('no cita ninguna fuente');
      const citadas: Fuente[] = [];
      for (const f of ids) {
        usadas.add(f);
        if (fuentes[f]) citadas.push({ id: f, ...fuentes[f] });
        else falla(`cita la fuente "${f}", que no está en fuentes.yml`);
      }
      const palabras = texto.split(/\s+/).length;
      if (palabras < 180) falla(`el texto tiene ${palabras} palabras y el mínimo es 180`);
      const html = compilarTexto(texto, join(dir, 'diagramas'), falla);
      if (/<h1/.test(html)) falla('los títulos del texto empiezan en ##');
      lecciones.push({ id: lid, html, preguntas, fuentes: citadas });
      for (const campo of ['titulo', 'resumen']) if (!cabeza[campo]) falla(`falta "${campo}" en la cabecera`);
      return {
        id: lid,
        nivel,
        titulo: String(cabeza.titulo),
        resumen: String(cabeza.resumen),
        // Lectura a 180 palabras por minuto más medio minuto por ejercicio.
        minutos: Math.max(1, Math.round(palabras / 180 + preguntas.length / 2)),
        preguntas: preguntas.map((p) => p.id),
      };
    });
    indice.push({ id, numero: i + 1, titulo: meta.titulo, corto: meta.corto, descripcion: meta.descripcion, objetivos: meta.objetivos, lecciones: entradas as ModuloIndice['lecciones'] });
    modulos.push({ id, lecciones });
  });

  if (deOpcion && largas / deOpcion > 0.4)
    avisos.push(`en ${largas} de ${deOpcion} preguntas de opción la respuesta correcta es la más larga: se puede adivinar`);
  for (const f of Object.keys(fuentes)) if (!usadas.has(f)) avisos.push(`fuentes.yml: nadie cita "${f}"`);

  const lids = new Set(indice.flatMap((m) => m.lecciones.map((l) => l.id)));
  const glosario: Termino[] = [];
  for (const linea of readFileSync(join(dir, 'glosario.md'), 'utf8').split('\n')) {
    if (!linea.startsWith('- ')) continue;
    const m = linea.match(/^- \*\*(.+?)\*\* \[(.+?)\]: (.+)$/);
    if (!m) errores.push(`glosario.md: no entiendo "${linea.slice(0, 50)}"`);
    else if (!lids.has(m[2]!)) errores.push(`glosario.md: "${m[1]}" apunta a la lección "${m[2]}", que no existe`);
    else glosario.push({ termino: m[1]!, leccion: m[2]!, definicion: enLinea(m[3]!) });
  }
  const nombres = glosario.map((t) => normalizar(t.termino));
  nombres.forEach((n, i) => nombres.indexOf(n) !== i && errores.push(`glosario.md: "${glosario[i]!.termino}" está repetido`));
  glosario.sort((a, b) => a.termino.localeCompare(b.termino, 'es'));

  return { indice, modulos, glosario, errores, avisos };
}
