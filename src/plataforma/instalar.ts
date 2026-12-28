interface Invitacion extends Event {
  prompt(): Promise<unknown>;
}
let invitacion: Invitacion | null = null;
const oyentes = new Set<(si: boolean) => void>();

/** El navegador avisa cuando se puede instalar; se guarda para ofrecerlo en Ajustes sin interrumpir. */
export function escucharInstalacion(): void {
  addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    invitacion = e as Invitacion;
    oyentes.forEach((f) => f(true));
  });
  addEventListener('appinstalled', () => {
    invitacion = null;
    oyentes.forEach((f) => f(false));
  });
}
export function alPoderInstalar(f: (si: boolean) => void): () => void {
  oyentes.add(f);
  f(invitacion !== null);
  return () => void oyentes.delete(f);
}
export const instalar = async () => invitacion?.prompt();
export const esIphone = () => /iPhone|iPad/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
export const yaInstalada = () => matchMedia('(display-mode: standalone)').matches || (navigator as { standalone?: boolean }).standalone === true;
