interface Invitation extends Event {
  prompt(): Promise<unknown>;
}
let invitation: Invitation | null = null;
const listeners = new Set<(can: boolean) => void>();

/** The browser tells us when it can be installed; we keep it to offer it in Settings without interrupting. */
export function listenForInstall(): void {
  addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    invitation = e as Invitation;
    listeners.forEach((f) => f(true));
  });
  addEventListener('appinstalled', () => {
    invitation = null;
    listeners.forEach((f) => f(false));
  });
}
export function onCanInstall(f: (can: boolean) => void): () => void {
  listeners.add(f);
  f(invitation !== null);
  return () => void listeners.delete(f);
}
export const install = async () => invitation?.prompt();
export const isIphone = () => /iPhone|iPad/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
export const isInstalled = () => matchMedia('(display-mode: standalone)').matches || (navigator as { standalone?: boolean }).standalone === true;
