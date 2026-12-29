import type { Language } from '../core/types.ts';
import { Notice } from '../core/notice.ts';
import { language, t } from '../i18n/language.ts';
import { native } from './mode.ts';
import { ask } from './expo.ts';

/** Reading aloud with the voice of the device. */
export interface Voice {
  speak(text: string): Promise<void>;
  hush(): void;
  /** The voice is made outside the device: people must be told. */
  online: boolean;
}

/** The accents we prefer in each language: the general ones first, and Latin American ones for Spanish. */
const ACCENTS: Record<Language, { tags: string[]; preferred: RegExp }> = {
  en: { tags: ['en-US', 'en-GB', 'en-AU'], preferred: /[-_](US|GB)/i },
  es: { tags: ['es-US', 'es-MX', 'es-ES'], preferred: /[-_](419|CO|MX|US|AR|CL|PE)/i },
};
const noVoice = () => new Notice(() => t.errors.noVoice);
const stopped = () => new Notice(() => t.errors.voiceStopped);

async function nativeVoice(): Promise<Voice> {
  const { TextToSpeech } = await import('@capacitor-community/text-to-speech');
  let lang = '';
  for (const l of ACCENTS[language].tags) {
    if (!lang && (await TextToSpeech.isLanguageSupported({ lang: l }).catch(() => ({ supported: false }))).supported) lang = l;
  }
  if (!lang) throw noVoice();
  return {
    online: false,
    speak: (text) =>
      TextToSpeech.speak({ text, lang, rate: 1 }).catch(() => {
        throw stopped();
      }),
    hush: () => void TextToSpeech.stop(),
  };
}

function webVoices(): Promise<SpeechSynthesisVoice[]> {
  const already = speechSynthesis.getVoices();
  if (already.length) return Promise.resolve(already);
  // Chrome hands them over a moment after they are asked for.
  return new Promise((r) => {
    const finish = () => r(speechSynthesis.getVoices());
    speechSynthesis.addEventListener('voiceschanged', finish, { once: true });
    setTimeout(finish, 1000);
  });
}

async function expoVoice(): Promise<Voice> {
  if (!(await ask('has-voice', { language }))) throw noVoice();
  return {
    online: false,
    speak: (text) =>
      ask('speak', { text }).then(
        () => {},
        () => {
          throw stopped();
        },
      ),
    hush: () => void ask('hush'),
  };
}

/** Finds a voice for the current language. */
export async function prepareVoice(): Promise<Voice> {
  if (__APP__ === 'expo') return expoVoice();
  if (native) return nativeVoice();
  if (!('speechSynthesis' in window)) throw new Notice(() => t.errors.voiceUnsupported);
  const { preferred } = ACCENTS[language];
  const candidates = (await webVoices()).filter((v) => v.lang.toLowerCase().startsWith(language));
  // First a voice of the device itself, and with one of the preferred accents if there is one.
  const score = (v: SpeechSynthesisVoice) => (v.localService ? 10 : 0) + (preferred.test(v.lang) ? 1 : 0);
  const voice = candidates.sort((a, b) => score(b) - score(a))[0];
  if (!voice) throw noVoice();
  return {
    online: !voice.localService,
    speak: (text) =>
      new Promise((done, fail) => {
        const u = new SpeechSynthesisUtterance(text);
        u.voice = voice;
        u.lang = voice.lang;
        u.onend = () => done();
        u.onerror = (ev) => (ev.error === 'canceled' || ev.error === 'interrupted' ? done() : fail(stopped()));
        speechSynthesis.speak(u);
      }),
    hush: () => speechSynthesis.cancel(),
  };
}
