/** Dónde corre la app: en el navegador, instalada desde una tienda o archivo, o dentro de un aula virtual. */
interface ApiScorm {
  LMSInitialize(x: ''): string;
  LMSFinish(x: ''): string;
  LMSGetValue(k: string): string;
  LMSSetValue(k: string, v: string): string;
  LMSCommit(x: ''): string;
}
declare global {
  interface Window {
    Capacitor?: { isNativePlatform?: () => boolean; getPlatform?: () => string };
    API?: ApiScorm;
    EduLoop?: { plataforma: string; datos: Record<string, string>; responder?: (id: number, error: string | null, valor?: unknown) => void };
    ReactNativeWebView?: { postMessage(t: string): void };
  }
}

/** Módulo único que muestra el paquete SCORM, o vacío. Lo escribe `herramientas/scorm.ts` en cada página. */
export const moduloAula = document.querySelector<HTMLMetaElement>('meta[name=modulo]')?.content ?? '';

/** Dentro de Expo Go: `iphone/App.tsx` pone la página en un visor y le entrega lo guardado. */
export const expo = __APP__ === 'expo';
export const nativo = expo || window.Capacitor?.isNativePlatform?.() === true;
export const plataforma = expo ? (window.EduLoop?.plataforma ?? 'ios') : nativo ? (window.Capacitor?.getPlatform?.() ?? '') : 'web';

function buscarApi(): ApiScorm | null {
  if (!moduloAula) return null;
  // El aula expone "API" en alguna ventana que contiene a esta, o en la que la abrió.
  const recorrer = (w: Window | null): ApiScorm | null => {
    for (let i = 0; w && i < 12; i++) {
      try {
        if (w.API) return w.API;
      } catch {
        return null; // Otra ventana de otro sitio: no se puede mirar.
      }
      if (w.parent === w) return null;
      w = w.parent;
    }
    return null;
  };
  return recorrer(window) ?? recorrer(window.opener as Window | null);
}
export const aula = buscarApi();
export const modo: 'web' | 'nativo' | 'aula' = moduloAula ? 'aula' : nativo ? 'nativo' : 'web';
