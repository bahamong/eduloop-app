import { nativo } from './modo.ts';

/** Lectura en voz alta con la voz del equipo. */
export interface Voz {
  hablar(texto: string): Promise<void>;
  callar(): void;
  /** La voz se procesa fuera del equipo: hay que decirlo. */
  enInternet: boolean;
}

async function vozNativa(): Promise<Voz> {
  const { TextToSpeech } = await import('@capacitor-community/text-to-speech');
  return {
    enInternet: false,
    hablar: (text) => TextToSpeech.speak({ text, lang: 'es-ES', rate: 1 }),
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

export async function prepararVoz(): Promise<Voz> {
  if (nativo) return vozNativa();
  if (!('speechSynthesis' in window)) throw new Error('Este navegador no puede leer en voz alta. Prueba con Chrome, Edge o Safari.');
  const es = (await voces()).filter((v) => v.lang.toLowerCase().startsWith('es'));
  // Primero una voz del propio equipo, y de Latinoamérica si la hay.
  const nota = (v: SpeechSynthesisVoice) => (v.localService ? 10 : 0) + (/[-_](419|CO|MX|US|AR|CL|PE)/i.test(v.lang) ? 1 : 0);
  const voz = es.sort((a, b) => nota(b) - nota(a))[0];
  if (!voz) throw new Error('Este equipo no tiene una voz en español. Puedes instalarla en los ajustes de idioma del sistema.');
  return {
    enInternet: !voz.localService,
    hablar: (texto) =>
      new Promise((bien, mal) => {
        const u = new SpeechSynthesisUtterance(texto);
        u.voice = voz;
        u.lang = voz.lang;
        u.onend = () => bien();
        u.onerror = (ev) => (ev.error === 'canceled' || ev.error === 'interrupted' ? bien() : mal(new Error('La lectura se detuvo. Toca Escuchar para intentarlo otra vez.')));
        speechSynthesis.speak(u);
      }),
    callar: () => speechSynthesis.cancel(),
  };
}
