/** Where the app runs: in the browser, installed from a store or a file, or inside a learning platform (LMS). */
import type { Language } from '../core/types.ts';

interface ScormApi {
  LMSInitialize(x: ''): string;
  LMSFinish(x: ''): string;
  LMSGetValue(k: string): string;
  LMSSetValue(k: string, v: string): string;
  LMSCommit(x: ''): string;
}
declare global {
  interface Window {
    Capacitor?: { isNativePlatform?: () => boolean; getPlatform?: () => string };
    API?: ScormApi;
    EduLoop?: { platform: string; data: Record<string, string>; reply?: (id: number, error: string | null, value?: unknown) => void };
    ReactNativeWebView?: { postMessage(t: string): void };
  }
}

const meta = (name: string) => document.querySelector<HTMLMetaElement>(`meta[name=${name}]`)?.content ?? '';

/** The only module that a SCORM package shows, or empty. `tools/scorm.ts` writes it in each page. */
export const lmsModule = meta('module');

/** Inside Expo Go: `iphone/App.tsx` puts the page in a viewer and hands it what was saved. */
export const expo = __APP__ === 'expo';
export const native = expo || window.Capacitor?.isNativePlatform?.() === true;
export const platform = expo ? (window.EduLoop?.platform ?? 'ios') : native ? (window.Capacitor?.getPlatform?.() ?? '') : 'web';

function findApi(): ScormApi | null {
  if (!lmsModule) return null;
  // The platform exposes "API" in some window that contains this one, or in the one that opened it.
  const walk = (w: Window | null): ScormApi | null => {
    for (let i = 0; w && i < 12; i++) {
      try {
        if (w.API) return w.API;
      } catch {
        return null; // A window from another site: we can't look inside.
      }
      if (w.parent === w) return null;
      w = w.parent;
    }
    return null;
  };
  return walk(window) ?? walk(window.opener as Window | null);
}
export const lmsApi = findApi();
export const mode: 'web' | 'native' | 'lms' = lmsModule ? 'lms' : native ? 'native' : 'web';

/** The language for someone who hasn't chosen yet: the one of the SCORM package, or the first one of the device that we have. */
export function deviceLanguage(): Language {
  const l = [meta('language'), ...navigator.languages].map((x) => x.slice(0, 2).toLowerCase()).find((x) => x === 'es' || x === 'en');
  return (l as Language | undefined) ?? 'en';
}
