import { defineConfig } from 'vitest/config';
import type { Plugin } from 'vite';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { LANGUAGES, readContent, type Content } from './tools/content.ts';

const ROOT = import.meta.dirname;

/** Hands over the course as modules: the index goes with the texts of its language, and each part is downloaded when it is opened. */
function content(): Plugin {
  let read: Content | null = null;
  const all = () => {
    read ??= readContent(ROOT);
    if (read.errors.length) throw new Error(`There are errors in the content:\n- ${read.errors.join('\n- ')}`);
    return read.courses;
  };
  const json = (x: unknown) => `export default JSON.parse(${JSON.stringify(JSON.stringify(x))})`;
  return {
    name: 'content',
    resolveId: (id) => (id.startsWith('virtual:') ? `\0${id}` : null),
    load(id) {
      if (!id.startsWith('\0virtual:')) return null;
      const path = id.slice('\0virtual:'.length);
      const courses = all();
      if (path === 'course') {
        const loaders = LANGUAGES.map((l) => {
          const parts = [...courses[l].index.map((m) => m.id), 'glossary'];
          return `${l}: { ${parts.map((p) => `${JSON.stringify(p)}: () => import('virtual:part/${l}-${p}')`).join(', ')} }`;
        });
        return `export default { ${loaders.join(', ')} }`;
      }
      for (const l of LANGUAGES) {
        const { index, modules, glossary } = courses[l];
        if (path === `index/${l}`) return json(index);
        if (path === `part/${l}-glossary`) return json(glossary);
        const m = modules.find((x) => path === `part/${l}-${x.id}`);
        if (m) return json(m);
      }
      return null;
    },
    configureServer(s) {
      s.watcher.add(`${ROOT}/content`);
      s.watcher.on('change', (f) => {
        if (!f.includes('/content/')) return;
        read = null;
        s.moduleGraph.invalidateAll();
        s.ws.send({ type: 'full-reload' });
      });
    },
  };
}

/**
 * The Firebase project for the accounts. It is read from NUBE ("cloud"), which can be the `firebaseConfig` block just
 * as the Firebase console gives it. This data is public by design: the rules decide who can read what.
 */
function cloud(): { apiKey: string; projectId: string } | null {
  const text = process.env.NUBE?.trim();
  if (!text) return null;
  const read = (k: string) => new RegExp(`${k}["']?\\s*:\\s*["']([\\w-]+)["']`).exec(text)?.[1];
  const [apiKey, projectId] = [read('apiKey'), read('projectId')];
  if (!apiKey || !projectId) throw new Error('NUBE has no apiKey and projectId. Copy the whole firebaseConfig block from the Firebase console.');
  return { apiKey, projectId };
}
const CLOUD = cloud();
const SERVICES = ['identitytoolkit', 'securetoken', 'firestore'].map((s) => `https://${s}.googleapis.com`);

/** Content policy: the browser stops the page from loading or sending anything to another site, except to the account. */
function policy(html: string): string {
  const scripts = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map((m) => `'sha256-${createHash('sha256').update(m[1]!).digest('base64')}'`);
  const rules = [
    "default-src 'none'",
    `script-src 'self' ${scripts.join(' ')}`,
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob:",
    "font-src 'self'",
    ["connect-src 'self'", ...(CLOUD ? SERVICES : [])].join(' '),
    "manifest-src 'self'",
    "worker-src 'self'",
    "base-uri 'none'",
    "form-action 'none'",
  ];
  return `<meta http-equiv="Content-Security-Policy" content="${rules.join('; ')}" />`;
}

/** Puts the CSS inside the HTML (one wait less on slow networks) and makes the list of files for offline use. */
function firstLoad(): Plugin {
  return {
    name: 'first-load',
    apply: 'build',
    enforce: 'post',
    // After Vite, which in its own step notes which files each chunk preloads.
    generateBundle: {
      order: 'post',
      handler(_, bundle) {
        const html = bundle['index.html'];
        if (html?.type !== 'asset') return;
        let text = String(html.source);
        for (const [name, a] of Object.entries(bundle)) {
          if (a.type !== 'asset' || !name.endsWith('.css') || !text.includes(name)) continue;
          // Inside the HTML the paths are relative to the root, not to the folder of the CSS.
          const css = String(a.source).replace(/url\((['"]?)(?:\.\/)?([\w.-]+\.woff2)\1\)/g, 'url(./assets/$2)');
          text = text.replace(new RegExp(`\\s*<link rel="stylesheet"[^>]*${name.replace(/[.]/g, '\\.')}">`), () => `\n<style>${css}</style>`);
          delete bundle[name];
          // The chunks that preloaded it already have it in the page: they point to the program, which is loaded too.
          const styles = name.split('/').pop()!;
          const program = Object.values(bundle).find((p) => p.type === 'chunk' && p.isEntry)!.fileName.split('/').pop()!;
          for (const p of Object.values(bundle)) if (p.type === 'chunk') p.code = p.code.replaceAll(styles, program);
        }
        // So that the texts of the chosen language start downloading along with the program, and not after it.
        const packs = LANGUAGES.map((l) => {
          const pack = Object.values(bundle).find((p) => p.type === 'chunk' && p.facadeModuleId === `${ROOT}/src/i18n/${l}.tsx`);
          return pack ? [l, `./${pack.fileName}`] : this.error(`The texts for "${l}" are not in a file of their own`);
        });
        if (!text.includes('var packs = {};')) this.error('index.html has no place for the list of languages');
        text = text.replace('var packs = {};', `var packs = ${JSON.stringify(Object.fromEntries(packs as [string, string][]))};`);
        if (!process.env.APP) text = text.replace('<meta charset="utf-8" />', (m) => `${m}\n    ${policy(text)}`);
        html.source = text;
        // What only the phone apps use is not stored in the browser.
        const fromApps = new Set(Object.values(bundle).flatMap((p) => (p.type === 'chunk' && p.moduleIds.some((id) => id.includes('/@capacitor')) ? [p.fileName] : [])));
        const files = [
          './',
          ...Object.keys(bundle).filter((n) => n !== 'index.html' && !n.endsWith('.map') && !n.includes('opendyslexic') && !fromApps.has(n)),
          'manifest.webmanifest',
          'manifest.es.webmanifest',
          'icon.svg',
          'icon-192.png',
        ];
        const version = createHash('sha256').update(text).update(files.join()).digest('hex').slice(0, 12);
        const sw = readFileSync(`${ROOT}/src/sw.js`, 'utf8').replace('__VERSION__', version).replace('__FILES__', JSON.stringify(files));
        this.emitFile({ type: 'asset', fileName: 'sw.js', source: sw });
        for (const p of Object.values(bundle)) {
          if (p.type !== 'chunk') continue;
          for (const [, n] of p.code.matchAll(/["'`]\.\/([\w.-]+\.(?:js|css|woff2))["'`]/g)) {
            if (n !== 'sw.js' && !bundle[`assets/${n}`]) this.error(`${p.fileName} uses ${n}, which is not in the site`);
          }
        }
      },
    },
  };
}

/** For the iPhone app: everything in a single page, because Expo Go receives it as text and not as a folder. */
function singleFile(): Plugin {
  return {
    name: 'single-file',
    apply: 'build',
    enforce: 'post',
    generateBundle: {
      order: 'post',
      handler(_, bundle) {
        const html = bundle['index.html'];
        const chunks = Object.values(bundle).filter((p) => p.type === 'chunk');
        if (html?.type !== 'asset' || chunks.length !== 1) return this.error(`There should be a single program and there are ${chunks.length}`);
        const { fileName, code } = chunks[0]!;
        const css = Object.values(bundle).find((p) => p.type === 'asset' && p.fileName.endsWith('.css'));
        if (css?.type !== 'asset') return this.error('The style sheet is missing');
        html.source = String(html.source)
          .replace(/\s*<link rel="(?:icon|manifest|apple-touch-icon|stylesheet)"[^>]*>/g, '')
          .replace(/\s*<meta property="og:[^>]*>/g, '')
          .replace(/\s*<script type="module"[^>]*><\/script>/, () => `\n    <style>${String(css.source)}</style>\n    <script type="module">${code.replaceAll('</script', '<\\/script')}</script>`);
        delete bundle[fileName];
        delete bundle[css.fileName];
      },
    },
  };
}

const EXPO = process.env.APP === 'expo';
const { version } = JSON.parse(readFileSync(`${ROOT}/package.json`, 'utf8')) as { version: string };

export default defineConfig({
  base: './',
  define: { __APP__: JSON.stringify(process.env.APP ?? ''), __APP_VERSION__: JSON.stringify(version), __CLOUD__: JSON.stringify(CLOUD) },
  plugins: [content(), EXPO ? singleFile() : firstLoad()],
  build: EXPO
    ? { outDir: 'output/iphone', emptyOutDir: true, copyPublicDir: false, assetsInlineLimit: () => true, target: 'es2022', modulePreload: { polyfill: false }, rolldownOptions: { output: { codeSplitting: false } } }
    : { assetsDir: 'assets', assetsInlineLimit: 0, target: 'es2022', modulePreload: { polyfill: false } },
  test: { include: ['tests/unit/**/*.test.ts'] },
});
