import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'io.github.bahamong.eduloop',
  appName: 'EduLoop',
  webDir: 'dist',
  // Sin registros en la consola del teléfono en la versión final.
  loggingBehavior: 'debug',
  // Solo para que las pruebas automáticas puedan mirar dentro de la app.
  android: { webContentsDebuggingEnabled: process.env.DEPURAR === '1' },
  plugins: {
    SystemBars: { initialViewportFitValueHint: 'cover' },
    LocalNotifications: { smallIcon: 'aviso', iconColor: '#1f46c7' },
  },
};
export default config;
