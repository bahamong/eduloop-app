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
  // La hora y la batería se leen sobre el color de la app, no sobre el del sistema.
  const barras = () => void SystemBars.setStyle({ style: document.documentElement.dataset.tema === 'oscuro' ? SystemBarsStyle.Dark : SystemBarsStyle.Light });
  new MutationObserver(barras).observe(document.documentElement, { attributeFilter: ['data-tema'] });
  barras();
  const { value } = await Preferences.get({ key: 'eduloop' });
  let espera = 0;
  conectarEspejo((t) => {
    clearTimeout(espera);
    espera = window.setTimeout(() => void Preferences.set({ key: 'eduloop', value: t }), 400);
  }, value);
}
