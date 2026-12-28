import { App } from '@capacitor/app';
import { SystemBars, SystemBarsStyle } from '@capacitor/core';
import { Preferences } from '@capacitor/preferences';
import { conectarEspejo } from '../estado/almacen.ts';

/** Botón Atrás de Android y copia del progreso fuera del navegador interno, que el sistema puede vaciar. */
export async function conectarTelefono(): Promise<void> {
  void App.addListener('backButton', ({ canGoBack }) => {
    const abierto = document.querySelector<HTMLDialogElement>('dialog[open]');
    const salir = document.querySelector<HTMLButtonElement>('.ronda-cabeza .redondo');
    if (abierto) abierto.close();
    else if (salir) salir.click();
    else if (canGoBack && location.hash && location.hash !== '#/') history.back();
    else void App.exitApp();
  });
  // La hora y la batería se leen sobre el color de la app. Con un WebView anterior al 140, Capacitor deja
  // esas franjas con el fondo del sistema: ahí los íconos siguen al sistema, o no se verían.
  const franjaDelSistema = Number(/Chrome\/(\d+)/.exec(navigator.userAgent)?.[1] ?? 140) < 140;
  const barras = () => {
    const deLaApp = document.documentElement.dataset.tema === 'oscuro' ? SystemBarsStyle.Dark : SystemBarsStyle.Light;
    void SystemBars.setStyle({ style: franjaDelSistema ? SystemBarsStyle.Default : deLaApp });
  };
  new MutationObserver(barras).observe(document.documentElement, { attributeFilter: ['data-tema'] });
  barras();
  const { value } = await Preferences.get({ key: 'eduloop' });
  // De a una escritura: si llegan varias mientras tanto, solo importa la última.
  let pendiente = '';
  let escribiendo = false;
  const escribir = async (t: string) => {
    pendiente = t;
    if (escribiendo) return;
    escribiendo = true;
    while (pendiente) {
      const value = pendiente;
      pendiente = '';
      await Preferences.set({ key: 'eduloop', value }).catch(() => {});
    }
    escribiendo = false;
  };
  conectarEspejo((t) => void escribir(t), value);
}
