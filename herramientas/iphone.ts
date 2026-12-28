/** Mete la página ya compilada en la app de iPhone. Uso: npm run iphone */
import { copyFileSync, readFileSync, writeFileSync } from 'node:fs';

const RAIZ = `${import.meta.dirname}/..`;
const html = readFileSync(`${RAIZ}/salida/iphone/index.html`, 'utf8');
// Nada debe quedar apuntando a un archivo suelto: dentro de Expo Go no hay de dónde bajarlo.
const sueltos = html.match(/(?:src|href)="\.\/[^"]+"|url\(\.\/[^)]+\)|import\("\.\/[^"]+"\)/g);
if (sueltos) throw new Error(`La página usa archivos que no van adentro: ${sueltos.join(', ')}`);
if (!html.includes('<meta charset="utf-8" />')) throw new Error('No encuentro dónde poner lo guardado');
writeFileSync(`${RAIZ}/iphone/web.ts`, `// Lo escribe herramientas/iphone.ts. No se edita a mano ni se guarda en el repositorio.\nexport default ${JSON.stringify(html)};\n`);
copyFileSync(`${RAIZ}/public/icono-512-lleno.png`, `${RAIZ}/iphone/icono.png`);
const { version } = JSON.parse(readFileSync(`${RAIZ}/package.json`, 'utf8')) as { version: string };
const config = JSON.parse(readFileSync(`${RAIZ}/iphone/app.json`, 'utf8')) as { expo: { version: string } };
if (config.expo.version !== version) throw new Error(`iphone/app.json dice ${config.expo.version} y package.json dice ${version}. Deben ser iguales.`);
console.log(`iphone/web.ts: ${Math.round(html.length / 1024)} KB`);
