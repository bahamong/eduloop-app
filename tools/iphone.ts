/** Puts the compiled page inside the iPhone app. Usage: npm run iphone */
import { copyFileSync, readFileSync, writeFileSync } from 'node:fs';

const ROOT = `${import.meta.dirname}/..`;
const html = readFileSync(`${ROOT}/output/iphone/index.html`, 'utf8');
// Nothing may point to a separate file: inside Expo Go there is nowhere to download it from.
const loose = html.match(/(?:src|href)="\.\/[^"]+"|url\(\.\/[^)]+\)|import\("\.\/[^"]+"\)/g);
if (loose) throw new Error(`The page uses files that don't go inside: ${loose.join(', ')}`);
if (!html.includes('<meta charset="utf-8" />')) throw new Error('There is no place to put the saved data');
writeFileSync(`${ROOT}/iphone/web.ts`, `// Written by tools/iphone.ts. It is not edited by hand or kept in the repository.\nexport default ${JSON.stringify(html)};\n`);
copyFileSync(`${ROOT}/public/icon-512-maskable.png`, `${ROOT}/iphone/icon.png`);
const { version } = JSON.parse(readFileSync(`${ROOT}/package.json`, 'utf8')) as { version: string };
const config = JSON.parse(readFileSync(`${ROOT}/iphone/app.json`, 'utf8')) as { expo: { version: string } };
if (config.expo.version !== version) throw new Error(`iphone/app.json says ${config.expo.version} and package.json says ${version}. They must be the same.`);
console.log(`iphone/web.ts: ${Math.round(html.length / 1024)} KB`);
