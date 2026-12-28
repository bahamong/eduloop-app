import { nativo } from './modo.ts';
import { Aviso } from '../nucleo/aviso.ts';
import { pedir } from './expo.ts';

/** Lectura en voz alta con la voz del equipo. */
export interface Voz {
  hablar(texto: string): Promise<void>;
  callar(): void;
  /** La voz se procesa fuera del equipo: hay que decirlo. */
  enInternet: boolean;
}

const SIN_VOZ = 'Este equipo no tiene una voz en español. Puedes instalarla en los ajustes de idioma del sistema.';
const SE_CORTO = 'La lectura se detuvo. Toca Escuchar para intentarlo otra vez.';

async function vozNativa(): Promise<Voz> {
  const { TextToSpeech } = await import('@capacitor-community/text-to-speech');
  let lang = '';
  for (const l of ['es-US', 'es-MX', 'es-ES']) {
    if (!lang && (await TextToSpeech.isLanguageSupported({ lang: l }).catch(() => ({ supported: false }))).supported) lang = l;
  }
  if (!lang) throw new Aviso(SIN_VOZ);
  return {
    enInternet: false,
    hablar: (text) =>
      TextToSpeech.speak({ text, lang, rate: 1 }).catch(() => {
        throw new Aviso(SE_CORTO);
      }),
    callar: () => void TextToSpeech.stop(),
  };
}

function voces(): Promise<SpeechSynthesisVoice[]> {
  const ya = speechSynthesis.getVoices();
  if (ya.length) return Promise.resolve(ya);
  // Chrome las entrega un momento después de pedirlas.
  return new Promise((r) => {
    const fin = () => r(speechSynthesis.getVoices());
    speechSynthesis.addEventListener('voiceschanged', fin, { once: true });
    setTimeout(fin, 1000);
  });
}

async function vozExpo(): Promise<Voz> {
  if (!(await pedir('hay-voz'))) throw new Aviso(SIN_VOZ);
  return {
    enInternet: false,
    hablar: (texto) =>
      pedir('hablar', { texto }).then(
        () => {},
        () => {
          throw new Aviso(SE_CORTO);
        },
      ),
    callar: () => void pedir('callar'),
  };
}

export async function prepararVoz(): Promise<Voz> {
  if (__APP__ === 'expo') return vozExpo();
  if (nativo) return vozNativa();
  if (!('speechSynthesis' in window)) throw new Aviso('Este navegador no puede leer en voz alta. Prueba con Chrome, Edge o Safari.');
  const es = (await voces()).filter((v) => v.lang.toLowerCase().startsWith('es'));
  // Primero una voz del propio equipo, y de Latinoamérica si la hay.
  const nota = (v: SpeechSynthesisVoice) => (v.localService ? 10 : 0) + (/[-_](419|CO|MX|US|AR|CL|PE)/i.test(v.lang) ? 1 : 0);
  const voz = es.sort((a, b) => nota(b) - nota(a))[0];
  if (!voz) throw new Aviso(SIN_VOZ);
  return {
    enInternet: !voz.localService,
    hablar: (texto) =>
      new Promise((bien, mal) => {
        const u = new SpeechSynthesisUtterance(texto);
        u.voice = voz;
        u.lang = voz.lang;
        u.onend = () => bien();
        u.onerror = (ev) => (ev.error === 'canceled' || ev.error === 'interrupted' ? bien() : mal(new Aviso(SE_CORTO)));
        speechSynthesis.speak(u);
      }),
    callar: () => speechSynthesis.cancel(),
  };
}
