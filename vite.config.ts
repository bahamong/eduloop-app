import { defineConfig } from 'vitest/config';
import type { Plugin } from 'vite';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { leerContenido, type Contenido } from './herramientas/contenido.ts';

const RAIZ = import.meta.dirname;

/** Entrega el curso como módulos: el índice va en la primera carga y cada módulo se baja cuando se abre. */
function contenido(): Plugin {
  let datos: Contenido | null = null;
  const leer = () => {
    datos ??= leerContenido(RAIZ);
    if (datos.errores.length) throw new Error(`Hay errores en el contenido:\n- ${datos.errores.join('\n- ')}`);
    return datos;
  };
  const json = (x: unknown) => `export default JSON.parse(${JSON.stringify(JSON.stringify(x))})`;
  return {
    name: 'contenido',
    resolveId: (id) => (id.startsWith('virtual:') ? `\0${id}` : null),
    load(id) {
      if (!id.startsWith('\0virtual:')) return null;
      const ruta = id.slice('\0virtual:'.length);
      const c = leer();
      if (ruta === 'indice') return json(c.indice);
      if (ruta === 'glosario') return json(c.glosario);
      if (ruta === 'modulos')
        return `export default { ${c.indice.map((m) => `${JSON.stringify(m.id)}: () => import('virtual:modulo/${m.id}')`).join(', ')} }`;
      const m = c.modulos.find((x) => `modulo/${x.id}` === ruta);
      return m ? json(m) : null;
    },
    configureServer(s) {
      s.watcher.add(`${RAIZ}/contenido`);
      s.watcher.on('change', (f) => {
        if (!f.includes('/contenido/')) return;
        datos = null;
        s.moduleGraph.invalidateAll();
        s.ws.send({ type: 'full-reload' });
      });
    },
  };
}

/**
 * El proyecto de Firebase de las cuentas. Se lee de NUBE, que puede ser el bloque `firebaseConfig` tal como lo copia
 * la consola de Firebase. Estos datos son públicos por diseño: quién puede leer qué lo deciden las reglas.
 */
function nube(): { apiKey: string; projectId: string } | null {
  const t = process.env.NUBE?.trim();
  if (!t) return null;
  const leer = (k: string) => new RegExp(`${k}["']?\\s*:\\s*["']([\\w-]+)["']`).exec(t)?.[1];
  const [apiKey, projectId] = [leer('apiKey'), leer('projectId')];
  if (!apiKey || !projectId) throw new Error('NUBE no tiene apiKey y projectId. Copia el bloque firebaseConfig completo de la consola de Firebase.');
  return { apiKey, projectId };
}
const NUBE = nube();
const SERVICIOS = ['identitytoolkit', 'securetoken', 'firestore'].map((s) => `https://${s}.googleapis.com`);

/** Política de contenido: el navegador impide que la página cargue o envíe algo a otro sitio, salvo a la cuenta. */
function permisos(html: string): string {
  const guiones = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map((m) => `'sha256-${createHash('sha256').update(m[1]!).digest('base64')}'`);
  const reglas = [
    "default-src 'none'",
    `script-src 'self' ${guiones.join(' ')}`,
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob:",
    "font-src 'self'",
    ["connect-src 'self'", ...(NUBE ? SERVICIOS : [])].join(' '),
    "manifest-src 'self'",
    "worker-src 'self'",
    "base-uri 'none'",
    "form-action 'none'",
  ];
  return `<meta http-equiv="Content-Security-Policy" content="${reglas.join('; ')}" />`;
}

/** Mete el CSS en el HTML (evita una espera más en redes lentas) y arma la lista de archivos sin conexión. */
function primeraCarga(): Plugin {
  return {
    name: 'primera-carga',
    apply: 'build',
    enforce: 'post',
    // Después de Vite, que en su propio paso anota qué archivos precarga cada trozo.
    generateBundle: {
      order: 'post',
      handler(_, paquete) {
        const html = paquete['index.html'];
        if (html?.type !== 'asset') return;
        let texto = String(html.source);
        for (const [nombre, a] of Object.entries(paquete)) {
          if (a.type !== 'asset' || !nombre.endsWith('.css') || !texto.includes(nombre)) continue;
          // Dentro del HTML las rutas son relativas a la raíz, no a la carpeta del CSS.
          const css = String(a.source).replace(/url\((['"]?)(?:\.\/)?([\w.-]+\.woff2)\1\)/g, 'url(./recursos/$2)');
          texto = texto.replace(new RegExp(`\\s*<link rel="stylesheet"[^>]*${nombre.replace(/[.]/g, '\\.')}">`), () => `\n<style>${css}</style>`);
          delete paquete[nombre];
          // Los trozos que lo precargaban ya lo tienen en la página: apuntan al programa, que también está cargado.
          const estilos = nombre.split('/').pop()!;
          const programa = Object.values(paquete).find((p) => p.type === 'chunk' && p.isEntry)!.fileName.split('/').pop()!;
          for (const p of Object.values(paquete)) if (p.type === 'chunk') p.code = p.code.replaceAll(estilos, programa);
        }
        if (!process.env.APP) texto = texto.replace('<meta charset="utf-8" />', (m) => `${m}\n    ${permisos(texto)}`);
        html.source = texto;
        // Lo que solo usan las apps del teléfono no se guarda en el navegador.
        const deApps = new Set(Object.values(paquete).flatMap((p) => (p.type === 'chunk' && p.moduleIds.some((id) => id.includes('/@capacitor')) ? [p.fileName] : [])));
        const archivos = ['./', ...Object.keys(paquete).filter((n) => n !== 'index.html' && !n.endsWith('.map') && !n.includes('opendyslexic') && !deApps.has(n)), 'manifest.webmanifest', 'icono.svg', 'icono-192.png'];
        const version = createHash('sha256').update(texto).update(archivos.join()).digest('hex').slice(0, 12);
        const sw = readFileSync(`${RAIZ}/src/sw.js`, 'utf8').replace('__VERSION__', version).replace('__ARCHIVOS__', JSON.stringify(archivos));
        this.emitFile({ type: 'asset', fileName: 'sw.js', source: sw });
        for (const p of Object.values(paquete)) {
          if (p.type !== 'chunk') continue;
          for (const [, n] of p.code.matchAll(/["'`]\.\/([\w.-]+\.(?:js|css|woff2))["'`]/g)) {
            if (n !== 'sw.js' && !paquete[`recursos/${n}`]) this.error(`${p.fileName} usa ${n}, que no quedó en el sitio`);
          }
        }
      },
    },
  };
}

/** Para la app de iPhone: todo en una sola página, porque Expo Go la recibe como texto y no como carpeta. */
function unSoloArchivo(): Plugin {
  return {
    name: 'un-solo-archivo',
    apply: 'build',
    enforce: 'post',
    generateBundle: {
      order: 'post',
      handler(_, paquete) {
        const html = paquete['index.html'];
        const trozos = Object.values(paquete).filter((p) => p.type === 'chunk');
        if (html?.type !== 'asset' || trozos.length !== 1) return this.error(`Debía quedar un solo programa y quedaron ${trozos.length}`);
        const { fileName, code } = trozos[0]!;
        const css = Object.values(paquete).find((p) => p.type === 'asset' && p.fileName.endsWith('.css'));
        if (css?.type !== 'asset') return this.error('Falta la hoja de estilos');
        html.source = String(html.source)
          .replace(/\s*<link rel="(?:icon|manifest|apple-touch-icon|stylesheet)"[^>]*>/g, '')
          .replace(/\s*<meta property="og:[^>]*>/g, '')
          .replace(/\s*<script type="module"[^>]*><\/script>/, () => `\n    <style>${String(css.source)}</style>\n    <script type="module">${code.replaceAll('</script', '<\\/script')}</script>`);
        delete paquete[fileName];
        delete paquete[css.fileName];
      },
    },
  };
}

const EXPO = process.env.APP === 'expo';
const paquete = JSON.parse(readFileSync(`${RAIZ}/package.json`, 'utf8')) as { version: string };

export default defineConfig({
  base: './',
  define: { __APP__: JSON.stringify(process.env.APP ?? ''), __APP_VERSION__: JSON.stringify(paquete.version), __NUBE__: JSON.stringify(NUBE) },
  plugins: [contenido(), EXPO ? unSoloArchivo() : primeraCarga()],
  build: EXPO
    ? { outDir: 'salida/iphone', emptyOutDir: true, copyPublicDir: false, assetsInlineLimit: () => true, target: 'es2022', modulePreload: { polyfill: false }, rolldownOptions: { output: { codeSplitting: false } } }
    : { assetsDir: 'recursos', assetsInlineLimit: 0, target: 'es2022', modulePreload: { polyfill: false } },
  test: { include: ['pruebas/unidad/**/*.test.ts'] },
});
