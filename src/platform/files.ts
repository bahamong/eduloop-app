import { native } from './mode.ts';
import { ask } from './expo.ts';
import { Notice } from '../core/notice.ts';
import { t } from '../i18n/language.ts';

/** Hands over a text file: a download in the browser, the share menu in the apps. */
export async function handOver(name: string, text: string): Promise<void> {
  if (__APP__ === 'expo') return void (await ask('share', { name, text }));
  if (native) {
    const [{ Filesystem, Directory, Encoding }, { Share }] = await Promise.all([import('@capacitor/filesystem'), import('@capacitor/share')]);
    const { uri } = await Filesystem.writeFile({ path: name, data: text, directory: Directory.Cache, encoding: Encoding.UTF8 });
    try {
      await Share.share({ title: name, files: [uri] });
    } catch (e) {
      // Closing the menu without choosing is not an error.
      if (!/cancel/i.test(String((e as Error).message))) throw e;
    }
    return;
  }
  const url = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
  const a = Object.assign(document.createElement('a'), { href: url, download: name });
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

/** Crops the photo to its center and shrinks it to 128 px, so that it is light and never leaves the device. */
export async function shrinkPhoto(file: File): Promise<string> {
  const unreadable = () => new Notice(() => t.errors.photo);
  if (!file.type.startsWith('image/')) throw unreadable();
  const img = await createImageBitmap(file).catch(() => {
    throw unreadable();
  });
  const side = Math.min(img.width, img.height);
  const canvas = Object.assign(document.createElement('canvas'), { width: 128, height: 128 });
  canvas.getContext('2d')!.drawImage(img, (img.width - side) / 2, (img.height - side) / 2, side, side, 0, 0, 128, 128);
  img.close();
  const webp = canvas.toDataURL('image/webp', 0.8);
  return webp.startsWith('data:image/webp') ? webp : canvas.toDataURL('image/jpeg', 0.8);
}
