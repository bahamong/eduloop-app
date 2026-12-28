import { App } from '@capacitor/app';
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
  const { value } = await Preferences.get({ key: 'eduloop' });
  let espera = 0;
  conectarEspejo((t) => {
    clearTimeout(espera);
    espera = window.setTimeout(() => void Preferences.set({ key: 'eduloop', value: t }), 400);
  }, value);
}
