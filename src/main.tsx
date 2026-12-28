import { render } from 'preact';
import './estilos/app.css';
import { App } from './App.tsx';
import { iniciar, ver } from './estado/almacen.ts';
import { hayNube } from './nube/config.ts';
import { aula, moduloAula, nativo } from './plataforma/modo.ts';
import { escucharInstalacion } from './plataforma/instalar.ts';
import { guardarSinConexion } from './plataforma/sinConexion.ts';

async function arrancar(): Promise<void> {
  if (moduloAula) {
    const { conectarAula } = await import('./plataforma/aula.ts');
    iniciar(conectarAula(aula, moduloAula));
  } else if (__APP__ === 'expo') {
    const m = await import('./plataforma/expo.ts');
    iniciar(m.medio);
    m.conectarExpo(ver);
  } else iniciar();
  escucharInstalacion();
  const raiz = document.getElementById('app')!;
  raiz.textContent = '';
  render(<App />, raiz);
  if (__APP__ !== 'expo' && nativo) void import('./plataforma/telefono.ts').then((m) => m.conectarTelefono());
  // Después de pintar, para no competir con la primera carga.
  const despues = () => {
    guardarSinConexion();
    if (hayNube && ver().nube) void import('./nube/nube.ts').then((m) => m.conectar());
  };
  if (document.readyState === 'complete') despues();
  else addEventListener('load', despues, { once: true });
}
void arrancar();
