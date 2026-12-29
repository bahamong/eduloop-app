import { expect, test, vi } from 'vitest';
import { explain, Notice } from '../../src/core/notice.ts';
import { switchLanguage, t } from '../../src/i18n/language.ts';

test('an expected error is shown as it is, and a technical one is replaced by one that says what to do', async () => {
  await switchLanguage('en');
  const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {});
  expect(explain(new Notice(() => 'Try a JPG or PNG photo.'))).toBe('Try a JPG or PNG photo.');
  const m = explain(new TypeError('Failed to fetch dynamically imported module'));
  expect(m).toContain('open it again');
  expect(m).not.toContain('Failed');
  expect(consoleError).toHaveBeenCalledOnce();
  consoleError.mockRestore();
});

test('a message already on screen changes with the language', async () => {
  await switchLanguage('en');
  const n = new Notice(() => t.errors.unexpected);
  const english = n.text();
  await switchLanguage('es');
  expect(n.text()).not.toBe(english);
  expect(n.text()).toContain('ábrelo otra vez');
});
