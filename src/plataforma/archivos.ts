import { nativo } from './modo.ts';
import { pedir } from './expo.ts';
import { Aviso } from '../nucleo/aviso.ts';

/** Entrega un archivo de texto: descarga en el navegador, menú de compartir en las apps. */
export async function entregar(nombre: string, texto: string): Promise<void> {
  if (__APP__ === 'expo') return void (await pedir('compartir', { nombre, texto }));
  if (nativo) {
    const [{ Filesystem, Directory, Encoding }, { Share }] = await Promise.all([import('@capacitor/filesystem'), import('@capacitor/share')]);
    const { uri } = await Filesystem.writeFile({ path: nombre, data: texto, directory: Directory.Cache, encoding: Encoding.UTF8 });
    try {
      await Share.share({ title: nombre, files: [uri] });
    } catch (e) {
      // Cerrar el menú sin elegir no es un error.
      if (!/cancel/i.test(String((e as Error).message))) throw e;
    }
    return;
  }
  const url = URL.createObjectURL(new Blob([texto], { type: 'application/json' }));
  const a = Object.assign(document.createElement('a'), { href: url, download: nombre });
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

/** Recorta la foto al centro y la reduce a 128 px, para que no pese ni salga del equipo. */
export async function reducirFoto(archivo: File): Promise<string> {
  const no = new Aviso('No se pudo leer esa imagen. Prueba con una foto JPG o PNG.');
  if (!archivo.type.startsWith('image/')) throw no;
  const img = await createImageBitmap(archivo).catch(() => {
    throw no;
  });
  const lado = Math.min(img.width, img.height);
  const lienzo = Object.assign(document.createElement('canvas'), { width: 128, height: 128 });
  lienzo.getContext('2d')!.drawImage(img, (img.width - lado) / 2, (img.height - lado) / 2, lado, lado, 0, 0, 128, 128);
  img.close();
  const webp = lienzo.toDataURL('image/webp', 0.8);
  return webp.startsWith('data:image/webp') ? webp : lienzo.toDataURL('image/jpeg', 0.8);
}
