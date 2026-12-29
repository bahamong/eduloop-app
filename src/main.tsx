import { render } from 'preact';
import './styles/app.css';
import { App } from './App.tsx';
import { start, state } from './state/store.ts';
import { changeLanguage } from './state/course.ts';
import { hasCloud } from './cloud/config.ts';
import { lmsApi, lmsModule, native } from './platform/mode.ts';
import { listenForInstall } from './platform/install.ts';
import { saveForOffline } from './platform/offline.ts';

async function launch(): Promise<void> {
  if (lmsModule) {
    const { connectLms } = await import('./platform/lms.ts');
    start(connectLms(lmsApi, lmsModule));
  } else if (__APP__ === 'expo') {
    const m = await import('./platform/expo.ts');
    start(m.storage);
    m.connectExpo(state);
  } else start();
  listenForInstall();
  await changeLanguage(state().settings.language);
  const root = document.getElementById('app')!;
  root.textContent = '';
  render(<App />, root);
  if (__APP__ !== 'expo' && native) void import('./platform/phone.ts').then((m) => m.connectPhone());
  // After painting, so as not to compete with the first load.
  const later = () => {
    saveForOffline();
    if (hasCloud && state().link) void import('./cloud/cloud.ts').then((m) => m.connect());
  };
  if (document.readyState === 'complete') later();
  else addEventListener('load', later, { once: true });
}
void launch();
