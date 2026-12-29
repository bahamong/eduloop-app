import { Notice } from '../core/notice.ts';
import { t } from '../i18n/language.ts';
import { ask } from './expo.ts';

const ID = 1;
const noPermission = (app: string) => new Notice(() => t.errors.noPermission(app));

/** Schedules the daily reminder on the phone itself, in the current language, or removes it if there is no time. */
export async function scheduleReminder(time: string): Promise<void> {
  const [hour, minute] = time.split(':').map(Number) as [number, number];
  const title = t.settings.reminderTitle;
  const body = t.settings.reminderText;
  if (__APP__ === 'expo') {
    if (!(await ask('reminder', time ? { hour, minute, title, body } : {}))) throw noPermission('Expo Go');
    return;
  }
  const { LocalNotifications } = await import('@capacitor/local-notifications');
  await LocalNotifications.cancel({ notifications: [{ id: ID }] });
  if (!time) return;
  const { display } = await LocalNotifications.requestPermissions();
  if (display !== 'granted') throw noPermission('EduLoop');
  await LocalNotifications.schedule({
    notifications: [
      {
        id: ID,
        title,
        body,
        schedule: { on: { hour, minute }, allowWhileIdle: true },
        // An exact alarm would send people through another permission screen, and studying doesn't need one.
        isExactNotification: false,
      },
    ],
  });
}
