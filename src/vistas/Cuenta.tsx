import type { TargetedEvent } from 'preact';
import { useEffect, useRef, useState } from 'preact/hooks';
import { usarEstado } from '../estado/almacen.ts';
import { indice } from '../estado/curso.ts';
import { avanceTotal } from '../nucleo/progreso.ts';
import { Aviso, explicar } from '../nucleo/aviso.ts';
import { hayNube } from '../nube/config.ts';
import { borrarCuenta, conectar, entrar, enviarEnlace, salir, sincronizar, usarNube } from '../nube/nube.ts';
import { porSubir } from '../nube/ronda.ts';
import { SinRed } from '../nube/servicio.ts';
import { Dialogo, plural, Titulo } from '../componentes/basicos.tsx';
import { NoEsta } from './NoEsta.tsx';

const CLAVE_MIN = 8;
const contar = (x: unknown) => (x instanceof SinRed ? 'No hay conexión con el servicio de cuentas. Revisa tu internet e inténtalo de nuevo.' : explicar(x));

function Clave({ nueva, texto, alEscribir }: { nueva: boolean; texto: string; alEscribir: (t: string) => void }) {
  const [verla, ponerVer] = useState(false);
  return (
    <div class="campo">
      <label for="clave">Contraseña{nueva && <small> (ocho caracteres o más)</small>}</label>
      <span class="con-boton">
        <input id="clave" type={(verla ? 'text' : 'password') as 'password'} required autocomplete={nueva ? 'new-password' : 'current-password'} autocapitalize="none" spellcheck={false} value={texto} onInput={(x) => alEscribir(x.currentTarget.value)} />
        <button type="button" class="enlace" aria-pressed={verla} onClick={() => ponerVer(!verla)}>
          {verla ? 'Ocultar' : 'Mostrar'}
        </button>
      </span>
    </div>
  );
}

/** Entrar o crear una cuenta. Con `fijo`, volver a entrar a la misma. */
function Formulario({ fijo = '' }: { fijo?: string }) {
  const e = usarEstado();
  const [nueva, ponerNueva] = useState(false);
  const [correo, ponerCorreo] = useState(fijo);
  const [clave, ponerClave] = useState('');
  const [ocupado, ponerOcupado] = useState(false);
  const [error, ponerError] = useState('');
  const [listo, ponerListo] = useState('');
  const campo = useRef<HTMLInputElement>(null);
  const hacer = async (f: () => Promise<void>) => {
    if (ocupado) return;
    ponerError('');
    ponerListo('');
    ponerOcupado(true);
    try {
      await f();
    } catch (x) {
      ponerError(contar(x));
    }
    ponerOcupado(false);
  };
  const enviar = (ev: TargetedEvent<HTMLFormElement>) => {
    ev.preventDefault();
    void hacer(async () => {
      const c = correo.trim();
      if (!/^\S+@\S+\.\S+$/.test(c)) throw (campo.current?.focus(), new Aviso('Ese correo no está bien escrito. Debe parecerse a nombre@correo.com.'));
      if (nueva && clave.length < CLAVE_MIN) throw (document.getElementById('clave')!.focus(), new Aviso('Esa contraseña es muy corta. Usa ocho caracteres o más.'));
      if (!clave) throw (document.getElementById('clave')!.focus(), new Aviso('Escribe tu contraseña.'));
      await entrar(c, clave, nueva);
    });
  };
  const olvide = () =>
    void hacer(async () => {
      if (!correo.trim()) throw (campo.current?.focus(), new Aviso('Escribe tu correo y vuelve a tocar «Olvidé mi contraseña».'));
      await enviarEnlace(correo.trim());
      ponerListo(`Si ${correo.trim()} tiene cuenta, en unos minutos le llega un correo con un enlace para poner otra contraseña. Mira también en no deseados.`);
    });
  const llevado = avanceTotal(e, indice).hechos;
  return (
    <form class="cuenta" onSubmit={enviar} noValidate>
      {!fijo && (
        <fieldset class="segmentos">
          <legend class="oculto">Qué quieres hacer</legend>
          {[false, true].map((n) => (
            <label key={String(n)}>
              <input type="radio" name="modo" checked={nueva === n} onChange={() => (ponerNueva(n), ponerError(''), ponerListo(''))} />
              <span>{n ? 'Crear cuenta' : 'Entrar'}</span>
            </label>
          ))}
        </fieldset>
      )}
      <div class="campo">
        <label for="correo">Correo</label>
        <input id="correo" ref={campo} type="email" required readOnly={fijo !== ''} autocomplete="username" autocapitalize="none" spellcheck={false} value={correo} onInput={(x) => ponerCorreo(x.currentTarget.value)} />
      </div>
      <Clave nueva={nueva} texto={clave} alEscribir={ponerClave} />
      <p class="mensaje" role="alert">
        {error}
      </p>
      <p class="mensaje" role="status">
        {listo}
      </p>
      {!fijo && (e.puntos > 0 || llevado > 0) && (
        <p class="nota">
          Lo que llevas en este equipo ({plural(llevado, 'paso', 'pasos')} y {plural(e.puntos, 'punto', 'puntos')}) se suma a la cuenta.
        </p>
      )}
      <div class="acciones">
        <button class="boton" type="submit" aria-disabled={ocupado}>
          {ocupado ? 'Un momento…' : nueva ? 'Crear cuenta' : 'Entrar'}
        </button>
        {!nueva && (
          <button class="enlace" type="button" onClick={olvide}>
            Olvidé mi contraseña
          </button>
        )}
      </div>
      {nueva && (
        <p class="nota">Al crearla, tu correo, tu nombre, tu foto y tu avance se guardan en Firebase, un servicio de Google. Puedes borrar la cuenta cuando quieras. Escribe bien el correo: sirve para recuperar la contraseña. <a href="#/acerca">Más sobre tus datos</a></p>
      )}
    </form>
  );
}

function Situacion() {
  const e = usarEstado();
  const { fase, mensaje, ultima } = usarNube();
  const hora = (t: number) => new Date(t).toLocaleString('es-CO', { day: 'numeric', month: 'long', hour: 'numeric', minute: '2-digit' });
  const falta = porSubir(e, Date.now());
  const cuando = Math.max(ultima, e.nube?.cuando ?? 0);
  const texto =
    fase === 'trabajando'
      ? 'Sincronizando…'
      : fase === 'sin-red'
        ? falta
          ? 'Sin conexión. Lo nuevo está guardado en este equipo y se sube solo cuando vuelva.'
          : 'Sin conexión. Se revisa la cuenta cuando vuelva.'
        : fase === 'fallo'
          ? mensaje
          : falta
            ? 'Hay cambios por subir. Se envían solos en unos segundos.'
            : 'Todo está sincronizado.';
  return (
    <p class={`situacion ${fase === 'fallo' || fase === 'sin-red' ? 'pendiente' : ''}`} role="status">
      <strong>{texto}</strong>
      {cuando > 0 && fase !== 'trabajando' && <small>Última vez: {hora(cuando)}</small>}
    </p>
  );
}

export function Cuenta() {
  const e = usarEstado();
  const { fase } = usarNube();
  const [saliendo, ponerSaliendo] = useState(false);
  const [borrando, ponerBorrando] = useState(false);
  const [clave, ponerClave] = useState('');
  const [error, ponerError] = useState('');
  const [ocupado, ponerOcupado] = useState(false);
  const [dicho, decir] = useState('');
  const dentro = e.nube !== null;
  const cortada = e.nube?.renovar === '';
  useEffect(() => conectar(), []);
  useEffect(() => {
    if (dentro) decir('');
  }, [dentro]);
  if (!hayNube) return <NoEsta />;
  const falta = porSubir(e, Date.now());
  const cerrar = (quitar: boolean) => {
    ponerSaliendo(false);
    salir(quitar);
    decir(quitar ? 'Cerraste la sesión y tu avance ya no está en este equipo.' : 'Cerraste la sesión. Tu avance se quedó también en este equipo.');
  };
  const borrar = async (ev: Event) => {
    ev.preventDefault();
    if (ocupado) return;
    ponerError('');
    ponerOcupado(true);
    try {
      await borrarCuenta(clave);
      ponerBorrando(false);
      decir('Se borró la cuenta con todo lo que guardaba. Tu avance sigue en este equipo.');
    } catch (x) {
      ponerError(contar(x));
    }
    ponerClave('');
    ponerOcupado(false);
  };
  return (
    <div class="hoja ajustes">
      <Titulo pestana="Tu cuenta">Tu cuenta</Titulo>
      <p class="mensaje" role="status">
        {dicho}
      </p>
      {!e.nube ? (
        <>
          <p class="entrada">Con una cuenta tu avance te sigue: lo que haces en el celular aparece en el computador, y al revés. Es opcional y gratis. Sin ella todo funciona igual, solo en este equipo.</p>
          <Formulario />
        </>
      ) : cortada ? (
        <>
          <p class="entrada">Tu cuenta se desconectó en este equipo, porque cambió la contraseña o porque se borró. Tu avance sigue aquí. Escribe la contraseña para volver a sincronizar.</p>
          <Formulario fijo={e.nube.correo} />
          <section>
            <button class="boton suave" onClick={() => ponerSaliendo(true)}>
              Dejar de usar esta cuenta aquí
            </button>
          </section>
        </>
      ) : (
        <>
          <p class="entrada">
            Entraste como <strong>{e.nube.correo}</strong>. Usa la misma cuenta en la página web, en Android y en iPhone.
          </p>
          <Situacion />
          <button class="boton" aria-disabled={fase === 'trabajando'} onClick={() => void sincronizar()}>
            Sincronizar ahora
          </button>
          <p class="nota">Se sincronizan tus lecciones, respuestas, exámenes, puntos, vidas, nombre y foto. El tamaño de la letra, los colores y la práctica que dejes a medias son de cada equipo.</p>
          <section>
            <h2>Salir</h2>
            <div class="acciones">
              <button class="boton suave" onClick={() => ponerSaliendo(true)}>
                Cerrar sesión
              </button>
              <button class="boton peligro" onClick={() => (ponerError(''), ponerBorrando(true))}>
                Borrar la cuenta
              </button>
            </div>
          </section>
        </>
      )}
      <Dialogo abierto={saliendo} titulo="¿Qué hacemos con tu avance en este equipo?" cerrar={() => ponerSaliendo(false)}>
        <p>
          {falta || cortada
            ? 'Puede haber avance que todavía no se subió a tu cuenta. Si lo quitas de aquí, eso se pierde.'
            : 'Tu avance está completo en tu cuenta. Si el equipo es prestado, quítalo de aquí.'}
        </p>
        <div class="acciones">
          <button class={`boton ${falta || cortada ? 'peligro' : ''}`} onClick={() => cerrar(true)}>
            Quitarlo de aquí
          </button>
          <button class="boton suave" onClick={() => cerrar(false)}>
            Dejarlo también aquí
          </button>
          <button class="boton suave" onClick={() => ponerSaliendo(false)}>
            Cancelar
          </button>
        </div>
      </Dialogo>
      <Dialogo abierto={borrando} titulo="¿Borrar tu cuenta?" cerrar={() => ponerBorrando(false)}>
        {borrando && (
          <form class="cuenta" onSubmit={borrar} noValidate>
            <p>Se borran tu correo y todo lo que hay guardado en la cuenta. Lo que está en este equipo se queda. No se puede deshacer.</p>
            <input type="text" hidden autocomplete="username" readOnly value={e.nube?.correo} />
            <Clave nueva={false} texto={clave} alEscribir={ponerClave} />
            <p class="mensaje" role="alert">
              {error}
            </p>
            <div class="acciones">
              <button class="boton peligro" type="submit" aria-disabled={ocupado}>
                {ocupado ? 'Borrando…' : 'Borrar la cuenta'}
              </button>
              <button class="boton suave" type="button" onClick={() => ponerBorrando(false)}>
                Conservarla
              </button>
            </div>
          </form>
        )}
      </Dialogo>
    </div>
  );
}
