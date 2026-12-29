import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'io.github.bahamong.eduloop',
  appName: 'EduLoop',
  webDir: 'dist',
  // Nothing in the console of the phone in the final version.
  loggingBehavior: 'debug',
  // Only so that the automatic tests can look inside the app.
  android: { webContentsDebuggingEnabled: process.env.DEBUG_APP === '1' },
  plugins: {
    SystemBars: { initialViewportFitValueHint: 'cover' },
    LocalNotifications: { smallIcon: 'badge', iconColor: '#1f46c7' },
  },
};
export default config;
