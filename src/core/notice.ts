import { t } from '../i18n/language.ts';

/** An error whose message is written for the person using the app. */
export class Notice extends Error {
  /** Read it when showing it: the language may have changed since it happened. */
  readonly text: () => string;
  constructor(text: () => string) {
    super(text());
    this.text = text;
  }
}

/** Turns anything that failed into something to show. Technical messages only go to the console. */
export function asNotice(e: unknown): Notice {
  if (e instanceof Notice) return e;
  console.error(e);
  return new Notice(() => t.errors.unexpected);
}
export const explain = (e: unknown): string => asNotice(e).text();
