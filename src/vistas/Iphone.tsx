import { usarEstado } from '../estado/almacen.ts';
import { hayNube } from '../nube/config.ts';
import { modo } from '../plataforma/modo.ts';
import { esIphone, yaInstalada } from '../plataforma/instalar.ts';
import { Titulo } from '../componentes/basicos.tsx';
import { NoEsta } from './NoEsta.tsx';

/** Pasos para tenerla en cualquier iPhone. Se puede compartir el enlace directo: #/iphone */
export function Iphone() {
  const e = usarEstado();
  if (modo !== 'web') return <NoEsta />;
  const conAvance = e.puntos > 0 || Object.keys(e.lecciones).length > 0;
  return (
    <div class="hoja">
      <Titulo pestana="En tu iPhone">EduLoop en tu iPhone</Titulo>
      {yaInstalada() ? (
        <p class="entrada">Ya la tienes instalada. {hayNube && !e.nube && <a href="#/cuenta">Entra con tu cuenta</a>}</p>
      ) : (
        <>
          <p class="entrada">Funciona en cualquier iPhone o iPad. Es gratis y no pasa por la App Store.</p>
          <ol class="instalar">
            {!esIphone() && (
              <li>
                En el iPhone, abre Safari y entra a <strong>bahamong.github.io/eduloop-app</strong>
              </li>
            )}
            <li>
              En Safari, toca <strong>Compartir</strong>, el cuadro con una flecha hacia arriba. Si no lo ves, está en el menú de los tres puntos.
            </li>
            <li>
              Baja en la lista, elige <strong>Agregar a inicio</strong> y toca <strong>Agregar</strong>. Si pregunta si quieres abrirla como app web, déjalo encendido.
            </li>
            <li>
              Abre EduLoop desde su ícono{hayNube && ' y entra con tu cuenta'}.
            </li>
          </ol>
          <h2>Tu avance</h2>
          <p>
            El ícono guarda sus datos aparte de Safari, así que la primera vez abre sin avance.{' '}
            {!hayNube
              ? 'Para llevar lo que ya hiciste, guarda tu progreso en un archivo desde Ajustes y ábrelo allá.'
              : e.nube
                ? 'Cuando entres con tu cuenta aparece todo lo que llevas.'
                : 'Con una cuenta lo recuperas ahí mismo, y lo ves también en el computador y en Android.'}
          </p>
          {hayNube && !e.nube && (
            <a class="boton" href="#/cuenta">
              {conAvance ? 'Crear una cuenta para llevar mi avance' : 'Crear una cuenta'}
            </a>
          )}
          <p class="nota">Funciona sin conexión después de abrirla una vez. No tiene el recordatorio diario, porque el iPhone no lo permite en páginas sin un servidor propio.</p>
        </>
      )}
    </div>
  );
}
