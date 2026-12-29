import { App } from '@capacitor/app';
import { SystemBars, SystemBarsStyle } from '@capacitor/core';
import { Preferences } from '@capacitor/preferences';
import { connectMirror, KEY } from '../state/store.ts';

/** Android's Back button, and a copy of the progress outside the inner browser, which the system can erase. */
export async function connectPhone(): Promise<void> {
  void App.addListener('backButton', ({ canGoBack }) => {
    const open = document.querySelector<HTMLDialogElement>('dialog[open]');
    const exit = document.querySelector<HTMLButtonElement>('.session-header .round-button');
    if (open) open.close();
    else if (exit) exit.click();
    else if (canGoBack && location.hash && location.hash !== '#/') history.back();
    else void App.exitApp();
  });
  // The clock and the battery are read on top of the app's color. With a WebView older than 140, Capacitor leaves
  // those strips with the system's background: there the icons follow the system, or they would be invisible.
  const systemStrip = Number(/Chrome\/(\d+)/.exec(navigator.userAgent)?.[1] ?? 140) < 140;
  const bars = () => {
    const own = document.documentElement.dataset.theme === 'dark' ? SystemBarsStyle.Dark : SystemBarsStyle.Light;
    void SystemBars.setStyle({ style: systemStrip ? SystemBarsStyle.Default : own });
  };
  new MutationObserver(bars).observe(document.documentElement, { attributeFilter: ['data-theme'] });
  bars();
  const { value } = await Preferences.get({ key: KEY });
  // One write at a time: if several arrive meanwhile, only the last one matters.
  let pending = '';
  let writing = false;
  const write = async (text: string) => {
    pending = text;
    if (writing) return;
    writing = true;
    while (pending) {
      const value = pending;
      pending = '';
      await Preferences.set({ key: KEY, value }).catch(() => {});
    }
    writing = false;
  };
  connectMirror((text) => void write(text), value);
}
