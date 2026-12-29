/**
 * Builds the SCORM 1.2 packages from dist/, one for each language: a page per module, each with its progress and grade.
 * Usage: npm run build && npm run scorm [folder]
 */
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { strToU8, zipSync, type Zippable } from 'fflate';
import { LANGUAGES, readContent } from './content.ts';
import { PASS_MARK } from '../src/core/progress.ts';
import { toSavedId } from '../src/core/saved.ts';
import type { Language } from '../src/core/types.ts';

const ROOT = `${import.meta.dirname}/..`;
const folder = process.argv[2] ?? `${ROOT}/dist`;
const { version } = JSON.parse(readFileSync(`${ROOT}/package.json`, 'utf8')) as { version: string };
const { courses } = readContent(ROOT);
const xml = (t: string) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

// The Spanish one keeps the name it has always had: there are links to it, and courses that were made with it.
const FILE: Record<Language, string> = { en: 'eduloop-scorm-1.2-en.zip', es: 'eduloop-scorm-1.2.zip' };
const TITLE: Record<Language, string> = { en: 'EduLoop: the software life cycle', es: 'EduLoop: el ciclo de vida del software' };

const cover = readFileSync(`${ROOT}/dist/index.html`, 'utf8');
// The web manifest and the icons are for installing the page; in a classroom they are not needed.
const base = cover.replace(/\s*<link rel="(?:manifest|apple-touch-icon)"[^>]*>/g, '').replace(/\s*<meta property="og:[^>]*>/g, '');
// What only the phone apps use doesn't travel in the package: the list is the one that the web uses offline.
const list = JSON.parse(/const FILES = (\[.*?\]);/s.exec(readFileSync(`${ROOT}/dist/sw.js`, 'utf8'))![1]!) as string[];
const files = [
  ...list.filter((a) => a.startsWith('assets/')),
  ...readdirSync(`${ROOT}/dist/assets`).filter((a) => a.includes('opendyslexic')).map((a) => `assets/${a}`),
  'icon.svg',
].sort();

mkdirSync(folder, { recursive: true });
for (const language of LANGUAGES) {
  // The identifiers and the names of the pages never change: a platform uses them to find what each student has done.
  const modules = courses[language].index.map((m) => ({ ...m, page: toSavedId(m.id) }));
  const zip: Zippable = {};
  for (const a of files) zip[a] = [new Uint8Array(readFileSync(`${ROOT}/dist/${a}`)), { level: a.endsWith('.woff2') ? 0 : 9 }];
  for (const m of modules)
    zip[`${m.page}.html`] = strToU8(
      base
        .replace(/<html lang="\w+"/, `<html lang="${language}"`)
        .replace('<meta name="theme-color"', `<meta name="module" content="${m.id}" />\n    <meta name="language" content="${language}" />\n    <meta name="theme-color"`)
        .replace(/<title>[^<]*<\/title>/, `<title>${xml(m.title)}</title>`),
    );
  zip['imsmanifest.xml'] = strToU8(`<?xml version="1.0" encoding="UTF-8"?>
<manifest identifier="io.github.bahamong.eduloop${language === 'es' ? '' : `.${language}`}" version="${version}"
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
      <title>${xml(TITLE[language])}</title>
${modules
  .map(
    (m) => `      <item identifier="item-${m.page}" identifierref="pagina-${m.page}" isvisible="true">
        <title>${xml(`${m.number}. ${m.title}`)}</title>
        <adlcp:masteryscore>${PASS_MARK}</adlcp:masteryscore>
      </item>`,
  )
  .join('\n')}
    </organization>
  </organizations>
  <resources>
${modules
  .map(
    (m) => `    <resource identifier="pagina-${m.page}" type="webcontent" adlcp:scormtype="sco" href="${m.page}.html">
      <file href="${m.page}.html" />
      <dependency identifierref="comun" />
    </resource>`,
  )
  .join('\n')}
    <resource identifier="comun" type="webcontent" adlcp:scormtype="asset">
${files.map((a) => `      <file href="${a}" />`).join('\n')}
    </resource>
  </resources>
</manifest>
`);
  const data = zipSync(zip, { mtime: new Date('2020-01-01T00:00:00Z') });
  writeFileSync(`${folder}/${FILE[language]}`, data);
  console.log(`${FILE[language]}: ${modules.length} modules, ${Object.keys(zip).length} files, ${Math.round(data.length / 1024)} KB`);
}
