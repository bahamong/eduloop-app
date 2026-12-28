import { Aviso } from '../nucleo/aviso.ts';
import { pedir } from './expo.ts';

const ID = 1;
const TITULO = 'Una vuelta corta';
const TEXTO = 'Con cinco minutos de repaso lo aprendido no se olvida.';
const SIN_PERMISO = (app: string) => `EduLoop no tiene permiso para enviar notificaciones. Actívalo en los ajustes del teléfono, en la sección de ${app}, e inténtalo otra vez.`;

/** Programa el recordatorio diario en el propio teléfono, o lo quita si no hay hora. */
export async function programarAviso(hora: string): Promise<void> {
  if (__APP__ === 'expo') {
    const [hora_, minuto] = hora.split(':').map(Number);
    const si = await pedir('aviso', hora ? { hora: hora_, minuto, titulo: TITULO, texto: TEXTO } : {});
    if (!si) throw new Aviso(SIN_PERMISO('Expo Go'));
    return;
  }
  const { LocalNotifications } = await import('@capacitor/local-notifications');
  await LocalNotifications.cancel({ notifications: [{ id: ID }] });
  if (!hora) return;
  const { display } = await LocalNotifications.requestPermissions();
  if (display !== 'granted') throw new Aviso(SIN_PERMISO('EduLoop'));
  const [hour, minute] = hora.split(':').map(Number) as [number, number];
  await LocalNotifications.schedule({
    notifications: [
      {
        id: ID,
        title: TITULO,
        body: TEXTO,
        schedule: { on: { hour, minute }, allowWhileIdle: true },
        // Una alarma exacta obligaría a pasar por otra pantalla de permisos, y para estudiar no hace falta.
        isExactNotification: false,
      },
    ],
  });
}
