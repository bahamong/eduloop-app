import type { ComponentChildren } from 'preact';
import { useEffect, useRef, useState } from 'preact/hooks';
import { cambiar, empezarDeCero, exportar, leerArchivo, sumarProgreso, usarEstado } from '../estado/almacen.ts';
import type { Ajustes as TAjustes, Estado } from '../nucleo/estado.ts';
import { avanceTotal } from '../nucleo/progreso.ts';
import { indice } from '../estado/curso.ts';
import { entregar, reducirFoto } from '../plataforma/archivos.ts';
import { modo, nativo, plataforma } from '../plataforma/modo.ts';
import { programarAviso } from '../plataforma/avisos.ts';
import { alPoderInstalar, esIphone, instalar, yaInstalada } from '../plataforma/instalar.ts';
import { Dialogo, plural, Titulo } from '../componentes/basicos.tsx';
import { Aviso, explicar } from '../nucleo/aviso.ts';
import { hayNube } from '../nube/config.ts';

const poner = (a: Partial<TAjustes>) => cambiar((e) => ({ ...e, ajustes: { ...e.ajustes, ...a } }));

function Interruptor({ si, texto, ayuda, al }: { si: boolean; texto: string; ayuda: ComponentChildren; al: (v: boolean) => void }) {
  return (
    <label class="interruptor">
      <span>
        <strong>{texto}</strong>
        <small>{ayuda}</small>
      </span>
      <input type="checkbox" role="switch" checked={si} onChange={(e) => al(e.currentTarget.checked)} />
    </label>
  );
}

function Instalar() {
  const [puede, poner] = useState(false);
  useEffect(() => alPoderInstalar(poner), []);
  if (modo !== 'web' || yaInstalada()) return null;
  return (
    <section>
      <h2>Tenerla como aplicación</h2>
      {puede ? (
        <>
          <p>Queda con su ícono y funciona sin conexión.</p>
          <button class="boton" onClick={() => void instalar()}>
            Instalar EduLoop
          </button>
        </>
      ) : esIphone() ? (
        <>
          <p>Queda con su ícono y funciona sin conexión.</p>
          <a class="boton suave" href="#/iphone">
            Ver cómo ponerla en este iPhone
          </a>
        </>
      ) : (
        <p>En el menú de tu navegador busca «Instalar aplicación» o «Agregar a la pantalla principal». Queda con su ícono y funciona sin conexión.</p>
      )}
      <p class="nota">
        Los archivos APK para Android se publican en la{' '}
        <a href="https://github.com/bahamong/eduloop-app/releases" target="_blank" rel="noreferrer">
          página de descargas
        </a>
        . {!esIphone() && <a href="#/iphone">Cómo ponerla en un iPhone</a>}
      </p>
    </section>
  );
}

export function Ajustes() {
  const e = usarEstado();
  const a = e.ajustes;
  const [mensaje, decir] = useState('');
  const [archivo, ponerArchivo] = useState<Estado | null>(null);
  const [borrando, borrar] = useState(false);
  const entrada = useRef<HTMLInputElement>(null);
  const foto = useRef<HTMLInputElement>(null);
  const intentar = (f: () => Promise<void>) => () => {
    decir('');
    f().catch((x) => decir(explicar(x)));
  };
  const abrir = async (f: File | undefined) => {
    if (!f) return;
    if (f.size > 2_000_000) throw new Aviso('Ese archivo es demasiado grande para ser un progreso de EduLoop.');
    ponerArchivo(leerArchivo(await f.text()));
  };
  const resumen = (x: Estado) => `${avanceTotal(x, indice).hechos} pasos del curso y ${plural(x.puntos, 'punto', 'puntos')}`;
  return (
    <div class="hoja ajustes">
      <Titulo pestana="Ajustes">Ajustes</Titulo>
      <p class="mensaje" role="alert">
        {mensaje}
      </p>
      <section>
        <h2>Cómo se ve</h2>
        <fieldset class="segmentos">
          <legend>Tema</legend>
          {(['auto', 'claro', 'oscuro'] as const).map((t) => (
            <label key={t}>
              <input type="radio" name="tema" checked={a.tema === t} onChange={() => poner({ tema: t })} />
              <span>{{ auto: 'Como el equipo', claro: 'Claro', oscuro: 'Oscuro' }[t]}</span>
            </label>
          ))}
        </fieldset>
        <label class="rango">
          <span>
            Tamaño del texto <output>{a.escala} %</output>
          </span>
          <input type="range" min={90} max={150} step={10} value={a.escala} onChange={(x) => poner({ escala: Number(x.currentTarget.value) })} />
        </label>
        <Interruptor si={a.contraste} texto="Alto contraste" ayuda="Bordes más marcados y colores sin tonos medios." al={(v) => poner({ contraste: v })} />
        <Interruptor si={a.dislexia} texto="Letra para dislexia" ayuda="Usa OpenDyslexic y separa más las líneas." al={(v) => poner({ dislexia: v })} />
      </section>
      <section>
        <h2>Cómo se practica</h2>
        <Interruptor si={a.vidas} texto="Jugar con vidas" ayuda="Cinco vidas. Fallar en una práctica cuesta una y vuelve en 20 minutos." al={(v) => poner({ vidas: v })} />
        {nativo && (
          <div class="aviso-diario">
            <Interruptor
              si={a.aviso !== ''}
              texto="Recordarme practicar"
              ayuda={`Una notificación al día, creada en este equipo.${plataforma === 'android' ? ' Puede llegar con unos minutos de retraso.' : ''}`}
              al={(v) =>
                intentar(async () => {
                  const hora = v ? '19:00' : '';
                  await programarAviso(hora);
                  poner({ aviso: hora });
                })()
              }
            />
            {a.aviso && (
              <label>
                Hora{' '}
                <input
                  type="time"
                  value={a.aviso}
                  onChange={(x) => {
                    const hora = x.currentTarget.value;
                    if (hora) intentar(async () => (await programarAviso(hora), void poner({ aviso: hora })))();
                  }}
                />
              </label>
            )}
          </div>
        )}
      </section>
      {hayNube && (
        <section>
          <h2>Tu cuenta</h2>
          <p>{e.nube ? <>Tu avance se sincroniza con la cuenta <strong>{e.nube.correo}</strong>.</> : 'Con una cuenta, lo que haces en el celular aparece en el computador, y al revés.'}</p>
          <a class="boton suave" href="#/cuenta">
            {e.nube ? 'Ver la cuenta' : 'Entrar o crear una cuenta'}
          </a>
        </section>
      )}
      {modo !== 'aula' && (
        <>
          <section>
            <h2>Quién estudia</h2>
            <div class="perfil">
              {e.perfil.foto ? <img src={e.perfil.foto} alt="Tu foto" width={72} height={72} /> : <span class="sin-foto" aria-hidden="true">{e.perfil.nombre.trim()[0]?.toUpperCase() ?? ''}</span>}
              <div>
                <label>
                  <span>Tu nombre (opcional)</span>
                  <input type="text" maxLength={40} autocomplete="given-name" value={e.perfil.nombre} onInput={(x) => { const nombre = x.currentTarget.value; cambiar((y) => ({ ...y, perfil: { ...y.perfil, nombre } })); }} />
                </label>
                <div class="acciones">
                  <button class="boton suave" onClick={() => foto.current!.click()}>
                    {e.perfil.foto ? 'Cambiar foto' : 'Poner una foto'}
                  </button>
                  {e.perfil.foto && (
                    <button class="boton suave" onClick={() => cambiar((y) => ({ ...y, perfil: { ...y.perfil, foto: '' } }))}>
                      Quitarla
                    </button>
                  )}
                </div>
              </div>
            </div>
            <input
              ref={foto}
              type="file"
              accept="image/*"
              hidden
              onChange={(x) => {
                const f = x.currentTarget.files?.[0];
                x.currentTarget.value = '';
                if (f) intentar(async () => { const nueva = await reducirFoto(f); cambiar((y) => ({ ...y, perfil: { ...y.perfil, foto: nueva } })); })();
              }}
            />
          </section>
          <section>
            <h2>Tu progreso</h2>
            <p>{e.nube ? 'Está en este equipo y en tu cuenta. También puedes guardar una copia en un archivo.' : `Se guarda solo en este equipo. Para pasarlo a otro, ${hayNube ? 'usa una cuenta, o ' : ''}guarda el archivo y ábrelo allá.`}</p>
            <div class="acciones">
              <button class="boton" onClick={intentar(() => entregar(`progreso-${new Date().toLocaleDateString('en-CA')}.eduloop.json`, exportar()))}>
                Guardar en un archivo
              </button>
              <button class="boton suave" onClick={() => entrada.current!.click()}>
                Abrir un archivo
              </button>
              <button class="boton peligro" onClick={() => borrar(true)}>
                Empezar de cero
              </button>
            </div>
            <input
              ref={entrada}
              type="file"
              accept=".json,application/json"
              hidden
              onChange={(x) => {
                const f = x.currentTarget.files?.[0];
                x.currentTarget.value = '';
                intentar(() => abrir(f))();
              }}
            />
          </section>
        </>
      )}
      <Instalar />
      <p>
        <a href="#/acerca">Acerca de EduLoop, fuentes y privacidad</a>
      </p>
      <Dialogo abierto={archivo !== null} titulo="¿Sumar este progreso?" cerrar={() => ponerArchivo(null)}>
        {archivo && (
          <>
            <p>El archivo tiene {resumen(archivo)}. Se une con lo que ya hay aquí y de cada cosa queda lo mejor. No se borra nada.</p>
            <div class="acciones">
              <button
                class="boton"
                onClick={() => {
                  sumarProgreso(archivo);
                  ponerArchivo(null);
                  decir('Listo: el progreso del archivo ya está en este equipo.');
                }}
              >
                Sumarlo
              </button>
              <button class="boton suave" onClick={() => ponerArchivo(null)}>
                Cancelar
              </button>
            </div>
          </>
        )}
      </Dialogo>
      <Dialogo abierto={borrando} titulo={e.nube ? '¿Borrar tu progreso de todos tus equipos?' : '¿Borrar tu progreso de este equipo?'} cerrar={() => borrar(false)}>
        <p>Se borran {resumen(e)}, junto con tu nombre y tu foto{e.nube && ', aquí, en tu cuenta y en los demás equipos donde la uses'}. No se puede deshacer. Si quieres conservarlo, guárdalo antes en un archivo.</p>
        <div class="acciones">
          <button
            class="boton peligro"
            onClick={() => {
              empezarDeCero();
              borrar(false);
              decir('Progreso borrado. La pista está vacía otra vez.');
            }}
          >
            Borrar todo
          </button>
          <button class="boton suave" onClick={() => borrar(false)}>
            Conservarlo
          </button>
        </div>
      </Dialogo>
    </div>
  );
}
