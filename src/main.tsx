import { render } from 'preact';
import './estilos/app.css';
import { App } from './App.tsx';
import { iniciar } from './estado/almacen.ts';
import { aula, moduloAula, nativo } from './plataforma/modo.ts';
import { escucharInstalacion } from './plataforma/instalar.ts';
import { guardarSinConexion } from './plataforma/sinConexion.ts';

async function arrancar(): Promise<void> {
  if (moduloAula) {
    const { conectarAula } = await import('./plataforma/aula.ts');
    iniciar(conectarAula(aula, moduloAula));
  } else iniciar();
  escucharInstalacion();
  const raiz = document.getElementById('app')!;
  raiz.textContent = '';
  render(<App />, raiz);
  if (nativo) void import('./plataforma/telefono.ts').then((m) => m.conectarTelefono());
  // Después de pintar, para no competir con la primera carga.
  if (document.readyState === 'complete') guardarSinConexion();
  else addEventListener('load', guardarSinConexion, { once: true });
}
void arrancar();
