import { expect, test, type Page } from '@playwright/test';
import { answer, check, inLanguage, lessons, openWith, openWithText, saved } from './helpers.ts';
import { newState, type State } from '../../src/core/state.ts';
import { deserialize, serialize, serialOf } from '../../src/core/saved.ts';

/** A simulated phone: it answers like the native part and writes down what the app asks for. `tests/android` uses a whole one. */
interface Phone {
  reminders: { id: number; title: string; isExactNotification?: boolean; schedule: { on: { hour: number; minute: number } } }[];
  permission: string;
  bars: string;
  left: boolean;
  copy: Record<string, string>;
  /** Milliseconds it takes to hand over the copy. */
  delay: number;
  back: (e: { canGoBack: boolean }) => void;
}
declare global {
  interface Window {
    phone: Phone;
  }
}
async function withPhone(page: Page, initial: Partial<Phone> = {}): Promise<void> {
  await page.addInitScript((initial) => {
    const p: Phone = { reminders: [], permission: 'granted', bars: '', left: false, delay: 0, copy: JSON.parse(sessionStorage.getItem('copy') ?? '{}'), back: () => {}, ...initial };
    window.phone = p;
    type Order = (o: any, call: (e: any) => void) => unknown;
    const parts: Record<string, Record<string, Order>> = {
      App: { addListener: (_, f) => ((p.back = f), '1'), exitApp: () => (p.left = true) },
      SystemBars: { setStyle: (o) => (p.bars = o.style) },
      Preferences: {
        get: async (o) => {
          await new Promise((r) => setTimeout(r, p.delay));
          return { value: p.copy[o.key] ?? null };
        },
        set: (o) => {
          p.copy[o.key] = o.value;
          sessionStorage.setItem('copy', JSON.stringify(p.copy));
        },
      },
      LocalNotifications: {
        cancel: (o) => (p.reminders = p.reminders.filter((a) => !o.notifications.some((n: { id: number }) => n.id === a.id))),
        requestPermissions: () => ({ display: p.permission }),
        schedule: (o) => p.reminders.push(...o.notifications),
      },
    };
    // That is how Capacitor announces the native parts, and how the page calls them.
    const call = async (part: string, order: string, o: unknown, f?: (e: any) => void) => parts[part]![order]!(o, f!);
    Object.assign(window, {
      androidBridge: {},
      Capacitor: {
        isNativePlatform: () => true,
        getPlatform: () => 'android',
        PluginHeaders: Object.entries(parts).map(([name, m]) => ({ name, methods: Object.keys(m).map((n) => ({ name: n, rtype: n === 'addListener' ? 'callback' : 'promise' })) })),
        nativePromise: call,
        nativeCallback: call,
      },
    });
  }, initial);
}
const back = (page: Page) => page.evaluate(() => window.phone.back({ canGoBack: history.length > 1 }));
/** The copy on the phone, or null if there is none yet. */
const copyOf = async (page: Page): Promise<State | null> => deserialize(await page.evaluate(() => window.phone.copy.eduloop ?? null));

test('the reminder is scheduled at the chosen time and removed', async ({ page }) => {
  await withPhone(page);
  await openWith(page, {}, '#/settings');
  await page.getByLabel('Remind me to practice').click();
  await expect(page.getByLabel('Time', { exact: true })).toHaveValue('19:00');
  await page.getByLabel('Time', { exact: true }).fill('06:30');
  await expect.poll(() => page.evaluate(() => window.phone.reminders.map((a) => a.schedule.on))).toEqual([{ hour: 6, minute: 30 }]);
  // With an exact alarm, Android would take the person out of the app to ask for another permission.
  expect(await page.evaluate(() => window.phone.reminders[0]!.isExactNotification)).toBe(false);
  await page.getByLabel('Remind me to practice').click();
  await expect(page.getByLabel('Time', { exact: true })).toHaveCount(0);
  await expect.poll(() => page.evaluate(() => window.phone.reminders)).toEqual([]);
});

test('on changing the language, the reminder already scheduled is written again in the new one', async ({ page }) => {
  await withPhone(page);
  await openWith(page, {}, '#/settings');
  await page.getByLabel('Remind me to practice').click();
  const reminders = () => page.evaluate(() => window.phone.reminders.map((a) => [a.title, a.schedule.on.hour]));
  await expect.poll(reminders).toEqual([['A short lap', 19]]);
  await page.getByText('Español', { exact: true }).click();
  await expect.poll(reminders).toEqual([['Una vuelta corta', 19]]);
});

test('without permission to notify, it says where to give it and does not stay on', async ({ page }) => {
  await withPhone(page, { permission: 'denied' });
  await openWith(page, {}, '#/settings');
  await page.getByLabel('Remind me to practice').click();
  await expect(page.getByText('EduLoop isn’t allowed to send notifications')).toBeVisible();
  await expect(page.getByLabel('Time', { exact: true })).toHaveCount(0);
  await expect(page.getByLabel('Remind me to practice')).not.toBeChecked();
});

test('the Back button goes back, leaves the practice and, on the track, closes the app', async ({ page }) => {
  await withPhone(page);
  await openWith(page, {}, '');
  await page.getByRole('link', { name: 'Start lesson 1' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('What the life cycle is');
  await page.getByRole('link', { name: 'Practice' }).click();
  await answer(page);
  // First it asks; Back again means staying.
  await back(page);
  await expect(page.getByRole('dialog')).toBeVisible();
  await back(page);
  await expect(page.getByRole('dialog')).toBeHidden();
  await expect(page.locator('#prompt')).toBeVisible();
  await page.goto('./#/');
  const track = page.locator('.velodrome');
  await expect(track).toBeVisible();
  await page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'Glossary' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Glossary');
  await back(page);
  await expect(track).toBeVisible();
  expect(await page.evaluate(() => window.phone.left)).toBe(false);
  await back(page);
  expect(await page.evaluate(() => window.phone.left)).toBe(true);
});

test('the phone’s clock changes color with the theme', async ({ page }) => {
  await withPhone(page);
  await openWith(page, {}, '#/settings');
  await page.getByText('Dark', { exact: true }).click();
  await expect.poll(() => page.evaluate(() => window.phone.bars)).toBe('DARK');
  await page.getByText('Light', { exact: true }).click();
  await expect.poll(() => page.evaluate(() => window.phone.bars)).toBe('LIGHT');
});

test('if the system empties the inner browser, the progress comes back from the copy', async ({ page }) => {
  await withPhone(page);
  await openWith(page, {}, '#/practice/process-b');
  await answer(page);
  await check(page);
  await expect.poll(async () => (await copyOf(page))?.points).toBe(10);
  await page.addInitScript(() => localStorage.clear());
  await page.goto('./');
  await expect(page.locator('.points-total')).toContainText('10');
  expect((await saved(page)).points).toBe(10);
});

test('what is done before the copy arrives is added, not written over', async ({ page }) => {
  const copy = { ...newState('es'), points: 340, lessons: lessons('models-b') };
  copy.settings.theme = 'dark';
  await withPhone(page, { delay: 1500, copy: { eduloop: serialize(copy) } });
  await page.goto('./#/read/process-b');
  await expect.poll(async () => Object.keys((await saved(page))?.lessons ?? {})).toEqual(['process-b']);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('What the life cycle is');
  await expect(page.locator('.points-total')).toContainText('340');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  // The language the person had chosen comes back with the copy.
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Qué es el ciclo de vida');
  expect(Object.keys((await saved(page)).lessons).sort()).toEqual(['models-b', 'process-b']);
  await expect.poll(async () => (await copyOf(page))!.lessons).toHaveProperty('process-b');
});

test('if the person started over, the old copy doesn’t come back', async ({ page }) => {
  await withPhone(page, { copy: { eduloop: serialize({ ...newState(), points: 340, lessons: lessons('models-b') }) } });
  await openWith(page, {});
  await expect.poll(async () => (await copyOf(page))!.points).toBe(0);
  await expect(page.locator('.points-total')).toContainText('0');
});

test('if the system closed the app suddenly, the last thing done counts', async ({ page }) => {
  const fresh = newState();
  const old: State = { ...fresh, points: 10, lessons: lessons('models-b'), settings: { ...fresh.settings, reminder: '19:00' } };
  await withPhone(page, { copy: { eduloop: serialize({ ...old, points: 30, settings: fresh.settings }, 7) } });
  await openWithText(page, serialize(old, 5), '#/settings');
  await expect(page.locator('.points-total')).toContainText('30');
  await expect(page.getByLabel('Remind me to practice')).not.toBeChecked();
  expect((await saved(page)).points).toBe(30);
  expect(serialOf(await page.evaluate(() => localStorage.getItem('eduloop')))).toBe(8);
});

test('a copy that fell behind doesn’t take the progress back to an earlier point', async ({ page }) => {
  const s = { ...newState(), ...inLanguage('en'), lessons: lessons('models-b') };
  await withPhone(page, { copy: { eduloop: serialize({ ...s, points: 10 }, 3) } });
  await openWithText(page, serialize({ ...s, points: 50 }, 9));
  await expect.poll(async () => (await copyOf(page))!.points).toBe(50);
  expect(serialOf(await page.evaluate(() => window.phone.copy.eduloop!))).toBe(9);
  await expect(page.locator('.points-total')).toContainText('50');
});
