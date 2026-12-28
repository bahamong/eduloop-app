/**
 * Conversación con la app de iPhone (`iphone/App.tsx`), que muestra esta página dentro de Expo Go.
 * Ella guarda los datos, comparte archivos, programa el recordatorio y pone la voz.
 */
import type { Medio } from '../estado/almacen.ts';
import type { Estado } from '../nucleo/estado.ts';

type Pedido = 'guardar' | 'compartir' | 'aviso' | 'hay-voz' | 'hablar' | 'callar' | 'barras' | 'abrir' | 'lista';

let n = 0;
const esperando = new Map<number, { bien: (v: unknown) => void; mal: (e: Error) => void }>();

const enviar = (m: object) => window.ReactNativeWebView!.postMessage(JSON.stringify(m));

export function pedir(tipo: Pedido, datos: object = {}): Promise<unknown> {
  return new Promise((bien, mal) => {
    const id = ++n;
    esperando.set(id, { bien, mal });
    enviar({ tipo, id, ...datos });
  });
}

/** Lo guardado llega con la página; cada cambio se envía para que quede en el teléfono. */
export const medio: Medio = {
  leer: (clave) => window.EduLoop!.datos[clave] || null,
  escribir: (clave, valor) => {
    window.EduLoop!.datos[clave] = valor;
    enviar({ tipo: 'guardar', clave, valor });
  },
};

export function conectarExpo(ver: () => Estado): void {
  window.EduLoop!.responder = (id, error, valor) => {
    const e = esperando.get(id);
    esperando.delete(id);
    if (error) e?.mal(new Error(error));
    else e?.bien(valor);
  };
  // La primera vez se deja algo guardado, para que el teléfono y la página partan de lo mismo.
  if (!medio.leer('eduloop')) medio.escribir('eduloop', JSON.stringify(ver()));
  // Los enlaces a otros sitios se abren en Safari, no encima de la app.
  addEventListener('click', (ev) => {
    const a = (ev.target as Element | null)?.closest?.<HTMLAnchorElement>('a[href^="http"]');
    if (!a) return;
    ev.preventDefault();
    void pedir('abrir', { url: a.href });
  });
  const barras = () => void pedir('barras', { oscuro: document.documentElement.dataset.tema === 'oscuro' });
  new MutationObserver(barras).observe(document.documentElement, { attributeFilter: ['data-tema'] });
  barras();
  void pedir('lista', { puntos: ver().puntos });
}
