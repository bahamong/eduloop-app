/**
 * Arma el paquete SCORM 1.2 a partir de dist/: una página por módulo, cada una con su avance y su nota.
 * Uso: npm run build && npm run scorm [salida.zip]
 */
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { strToU8, zipSync, type Zippable } from 'fflate';
import { leerContenido } from './contenido.ts';
import { APROBAR } from '../src/nucleo/progreso.ts';

const RAIZ = `${import.meta.dirname}/..`;
const salida = process.argv[2] ?? `${RAIZ}/dist/eduloop-scorm-1.2.zip`;
const { version } = JSON.parse(readFileSync(`${RAIZ}/package.json`, 'utf8')) as { version: string };
const { indice } = leerContenido(RAIZ);
const xml = (t: string) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const portada = readFileSync(`${RAIZ}/dist/index.html`, 'utf8');
// El manifiesto web y los íconos son para instalar la página; en un aula sobran.
const base = portada.replace(/\s*<link rel="(?:manifest|apple-touch-icon)"[^>]*>/g, '').replace(/\s*<meta property="og:[^>]*>/g, '');
// Lo que solo usan las apps del teléfono no viaja en el paquete: se sigue la lista que usa la web sin conexión.
const lista = JSON.parse(/const ARCHIVOS = (\[.*?\]);/s.exec(readFileSync(`${RAIZ}/dist/sw.js`, 'utf8'))![1]!) as string[];
const archivos = [
  ...lista.filter((a) => a.startsWith('recursos/')),
  ...readdirSync(`${RAIZ}/dist/recursos`).filter((a) => a.includes('opendyslexic')).map((a) => `recursos/${a}`),
  'icono.svg',
].sort();

const zip: Zippable = {};
for (const a of archivos) zip[a] = [new Uint8Array(readFileSync(`${RAIZ}/dist/${a}`)), { level: a.endsWith('.woff2') ? 0 : 9 }];
for (const m of indice)
  zip[`${m.id}.html`] = strToU8(
    base
      .replace('<meta name="theme-color"', `<meta name="modulo" content="${m.id}" />\n    <meta name="theme-color"`)
      .replace(/<title>[^<]*<\/title>/, `<title>${xml(m.titulo)}</title>`),
  );

zip['imsmanifest.xml'] = strToU8(`<?xml version="1.0" encoding="UTF-8"?>
<manifest identifier="io.github.bahamong.eduloop" version="${version}"
  xmlns="http://www.imsproject.org/xsd/imscp_rootv1p1p2"
  xmlns:adlcp="http://www.adlnet.org/xsd/adlcp_rootv1p2"
  xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"
  xsi:schemaLocation="http://www.imsproject.org/xsd/imscp_rootv1p1p2 imscp_rootv1p1p2.xsd http://www.adlnet.org/xsd/adlcp_rootv1p2 adlcp_rootv1p2.xsd">
  <metadata>
    <schema>ADL SCORM</schema>
    <schemaversion>1.2</schemaversion>
  </metadata>
  <organizations default="curso">
    <organization identifier="curso">
      <title>EduLoop: el ciclo de vida del software</title>
${indice
  .map(
    (m) => `      <item identifier="item-${m.id}" identifierref="pagina-${m.id}" isvisible="true">
        <title>${xml(`${m.numero}. ${m.titulo}`)}</title>
        <adlcp:masteryscore>${APROBAR}</adlcp:masteryscore>
      </item>`,
  )
  .join('\n')}
    </organization>
  </organizations>
  <resources>
${indice
  .map(
    (m) => `    <resource identifier="pagina-${m.id}" type="webcontent" adlcp:scormtype="sco" href="${m.id}.html">
      <file href="${m.id}.html" />
      <dependency identifierref="comun" />
    </resource>`,
  )
  .join('\n')}
    <resource identifier="comun" type="webcontent" adlcp:scormtype="asset">
${archivos.map((a) => `      <file href="${a}" />`).join('\n')}
    </resource>
  </resources>
</manifest>
`);

mkdirSync(dirname(salida), { recursive: true });
const datos = zipSync(zip, { mtime: new Date('2020-01-01T00:00:00Z') });
writeFileSync(salida, datos);
console.log(`${salida}: ${indice.length} módulos, ${Object.keys(zip).length} archivos, ${Math.round(datos.length / 1024)} KB`);
