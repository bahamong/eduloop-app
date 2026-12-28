import { Aviso } from '../nucleo/aviso.ts';

const ID = 1;

/** Programa el recordatorio diario en el propio teléfono, o lo quita si no hay hora. */
export async function programarAviso(hora: string): Promise<void> {
  const { LocalNotifications } = await import('@capacitor/local-notifications');
  await LocalNotifications.cancel({ notifications: [{ id: ID }] });
  if (!hora) return;
  const { display } = await LocalNotifications.requestPermissions();
  if (display !== 'granted') throw new Aviso('EduLoop no tiene permiso para enviar notificaciones. Actívalo en los ajustes del teléfono, en la sección de EduLoop, e inténtalo otra vez.');
  const [hour, minute] = hora.split(':').map(Number) as [number, number];
  await LocalNotifications.schedule({
    notifications: [
      {
        id: ID,
        title: 'Una vuelta corta',
        body: 'Con cinco minutos de repaso lo aprendido no se olvida.',
        schedule: { on: { hour, minute }, allowWhileIdle: true },
        // Una alarma exacta obligaría a pasar por otra pantalla de permisos, y para estudiar no hace falta.
        isExactNotification: false,
      },
    ],
  });
}
