import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks';
import { buscarLeccion, indice, moduloDePregunta, preguntaLista, usarModulos } from '../estado/curso.ts';
import { cambiar, usarEstado, ver } from '../estado/almacen.ts';
import * as juego from '../nucleo/juego.ts';
import type { Pregunta, Respuesta } from '../nucleo/tipos.ts';
import { avanceModulo, leccionDe, paraPracticar, pendientes, siguiente } from '../nucleo/progreso.ts';
import { faltaParaVida, vidasAlDia } from '../nucleo/vidas.ts';
import { diaDe, reloj } from '../nucleo/tiempo.ts';
import { completa, Ejercicio, respuestaFinal, Solucion } from '../componentes/Ejercicio.tsx';
import { Dialogo, Espera, Icono, plural, Rico, Titulo, Vuelta } from '../componentes/basicos.tsx';
import { NoEsta } from './NoEsta.tsx';

/** Último resultado: vive hasta salir de la pantalla. */
let resumen: juego.ResumenPractica | null = null;

function nombreSesion(id: string): string {
  if (id === 'repaso') return 'tu repaso';
  const l = buscarLeccion(id);
  if (l) return `la práctica de «${l.leccion.titulo}»`;
  return id === 'general' ? 'el examen general' : `el examen de ${indice.find((m) => m.id === id)?.titulo ?? 'un módulo'}`;
}

/** Había otra cosa a medias: la persona decide si la deja. */
export function OtraAMedias({ seguir }: { seguir: () => void }) {
  const s = ver().sesion!;
  const href = s.tipo === 'repaso' ? '#/repaso' : s.tipo === 'examen' ? `#/examen/${s.id}` : `#/practicar/${s.id}`;
  return (
    <div class="hoja">
      <Titulo pestana="Tienes algo a medias">Tienes algo a medias</Titulo>
      <p class="entrada">
        Dejaste sin terminar {nombreSesion(s.id)}. Si empiezas otra cosa, {s.tipo === 'examen' ? 'se borran las respuestas de ese examen' : 'pierdes el puesto donde ibas, pero no los puntos ni lo aprendido'}.
      </p>
      <div class="acciones">
        <a class="boton" href={href}>
          Retomar lo que dejé
        </a>
        <button class="boton suave" onClick={seguir}>
          Dejarlo y empezar esta
        </button>
      </div>
    </div>
  );
}

function SinVidas({ volver }: { volver: string }) {
  const e = usarEstado();
  const [ahora, poner] = useState(Date.now());
  useEffect(() => {
    const t = setInterval(() => {
      poner(Date.now());
      cambiar((x) => {
        const v = vidasAlDia(x.vidas, Date.now());
        return v === x.vidas ? x : { ...x, vidas: v };
      });
    }, 1000);
    return () => clearInterval(t);
  }, []);
  return (
    <div class="hoja">
      <Titulo pestana="Sin vidas">Te quedaste sin vidas</Titulo>
      <p class="entrada">
        La próxima llega en <strong class="reloj">{reloj(faltaParaVida(e.vidas, ahora))}</strong>. Tu práctica queda guardada donde vas.
      </p>
      <p>Mientras tanto puedes ganar una: acierta {juego.ACIERTOS_POR_VIDA} preguntas en el repaso. Ahí fallar no cuesta nada.</p>
      <div class="acciones">
        <a class="boton" href="#/repaso">
          Repasar y ganar una vida
        </a>
        <a class="boton suave" href={volver}>
          Volver a leer la lección
        </a>
      </div>
      <p class="nota">
        ¿Prefieres practicar sin vidas? Puedes apagarlas en <a href="#/ajustes">Ajustes</a>.
      </p>
    </div>
  );
}

interface Corregida {
  p: Pregunta;
  valor: Respuesta;
  efecto: juego.Efecto;
  semilla: number;
}

/** Pantalla de preguntas de una lección o del repaso. */
function Ronda({ salir, alTerminar }: { salir: string; alTerminar: () => void }) {
  const e = usarEstado();
  const s = e.sesion!;
  const [valor, poner] = useState<Respuesta | undefined>(undefined);
  const [hecha, ponerHecha] = useState<Corregida | null>(null);
  const [saliendo, salirAhora] = useState(false);
  const panel = useRef<HTMLDivElement>(null);
  const p = hecha?.p ?? preguntaLista(s.cola[0] ?? '');
  // Al volver a ver una pregunta fallada, cambia el orden de las opciones.
  const semilla = hecha?.semilla ?? s.semilla + (s.falladas.includes(p?.id ?? '') ? 1 : 0);
  const pct = ((s.total - s.cola.length) / s.total) * 100;

  // Antes de pintar: quien use el teclado muy rápido no debe encontrar el foco en el lugar viejo.
  useLayoutEffect(() => {
    if (hecha) panel.current?.focus({ preventScroll: true });
    else {
      scrollTo(0, 0);
      document.querySelector<HTMLElement>('#enunciado')?.focus({ preventScroll: true });
    }
  }, [hecha]);
  // Se cerró justo después de la última respuesta: solo falta mostrar el resultado.
  useEffect(() => {
    if (!hecha && !s.cola.length) alTerminar();
  }, [hecha, s.cola.length]);
  if (!p) return null;

  const comprobar = (ev: Event) => {
    ev.preventDefault();
    if (hecha) return seguir();
    if (!completa(p, valor)) return;
    const r = respuestaFinal(p, valor, semilla);
    let efecto: juego.Efecto;
    cambiar((x) => {
      const y = juego.responder(x, p, r, Date.now());
      efecto = y.efecto;
      return y.estado;
    });
    ponerHecha({ p, valor: r, efecto: efecto!, semilla });
  };
  const seguir = () => {
    if (!s.cola.length) return alTerminar();
    poner(undefined);
    ponerHecha(null);
  };
  const vidas = e.ajustes.vidas && s.tipo === 'leccion';
  if (vidas && !hecha && e.vidas.n === 0) return <SinVidas volver={`#/leer/${s.id}`} />;
  const f = hecha?.efecto;
  return (
    <form class="ronda" onSubmit={comprobar}>
      <header class="ronda-cabeza">
        <button type="button" class="redondo" aria-label="Salir" onClick={() => salirAhora(true)}>
          <Icono n="cerrar" />
        </button>
        <div class="ronda-avance">
          <Vuelta pct={pct} ancho={56} />
          <span>
            {s.total - s.cola.length} de {s.total}
            <span class="oculto"> listas</span>
          </span>
        </div>
        {vidas ? (
          <span class="vidas">
            <Icono n="vida" /> {e.vidas.n}
            <span class="oculto"> {e.vidas.n === 1 ? 'vida' : 'vidas'}</span>
          </span>
        ) : (
          <span class="nota">{s.tipo === 'repaso' ? 'Sin vidas en juego' : ''}</span>
        )}
      </header>
      <h1 class="oculto" tabIndex={-1}>
        {s.tipo === 'repaso' ? 'Repaso' : `Práctica: ${buscarLeccion(s.id)?.leccion.titulo}`}
      </h1>
      <div class="ronda-cuerpo">
        <Ejercicio key={`${p.id}-${semilla}`} p={p} semilla={semilla} valor={hecha?.valor ?? valor} cambiar={poner} revisada={hecha !== null} />
      </div>
      <div class={`ronda-pie ${f ? (f.bien ? 'bien' : 'mal') : ''}`}>
        {f && (
          <div class="correccion" ref={panel} tabIndex={-1}>
            <h2>
              <Icono n={f.bien ? 'bien' : 'mal'} />
              {f.bien ? (f.casi ? 'Correcto, revisa cómo se escribe' : 'Correcto') : 'No es correcto'}
              {f.puntos > 0 && <span class="puntos">+{f.puntos}</span>}
            </h2>
            {((!f.bien && p.tipo !== 'opcion') || f.casi) && <Solucion p={p} />}
            <Rico como="p" html={p.explicacion} />
            {!f.bien && <p class="nota">Vuelve al final de esta ronda{f.perdioVida ? '. Perdiste una vida' : ''}.</p>}
            {f.ganoVida && <p class="nota">Ganaste una vida.</p>}
          </div>
        )}
        <button class="boton grande" type="submit" aria-disabled={!hecha && !completa(p, valor)}>
          {hecha ? 'Continuar' : 'Comprobar'}
        </button>
      </div>
      <Dialogo abierto={saliendo} titulo="¿Salir de la práctica?" cerrar={() => salirAhora(false)}>
        <p>Queda guardada donde vas. Puedes retomarla desde la pista.</p>
        <div class="acciones">
          <a class="boton" href={salir}>
            Salir
          </a>
          <button type="button" class="boton suave" onClick={() => salirAhora(false)}>
            Seguir aquí
          </button>
        </div>
      </Dialogo>
    </form>
  );
}

function cerrarRonda(): void {
  cambiar((x) => {
    const t = juego.terminarPractica(x, Date.now());
    resumen = t.resumen;
    return t.estado;
  });
}
const semillaNueva = () => Math.floor(Math.random() * 1e9);

export function Practicar({ id }: { id: string }) {
  const e = usarEstado();
  const r = buscarLeccion(id);
  const carga = usarModulos(r ? [r.modulo.id] : []);
  const [, otra] = useState(0);
  useEffect(() => () => void (resumen = null), [id]);
  if (!r) return <NoEsta />;
  const { modulo, leccion } = r;
  const cerrada = leccion.nivel === 'avanzado' && !avanceModulo(e, modulo).abreAvanzado;
  if (cerrada)
    return (
      <div class="hoja">
        <Titulo pestana={leccion.titulo}>Esta práctica todavía está cerrada</Titulo>
        <p class="entrada">Termina primero «{modulo.lecciones[0].titulo}».</p>
        <a class="boton" href={`#/leer/${modulo.lecciones[0].id}`}>
          Ir al nivel básico
        </a>
      </div>
    );
  if (carga.estado !== 'listo') return <Espera carga={carga} que="la práctica" />;
  const empezar = () => cambiar((x) => juego.empezarLeccion(x, id, leccion.preguntas, semillaNueva()));
  if (resumen?.id === id) return <Resultado r={resumen} repetir={() => ((resumen = null), empezar(), otra((n) => n + 1))} />;
  // Una sesión con preguntas que ya no existen en el curso no se puede retomar.
  if (e.sesion?.id === id && e.sesion.cola.every((q) => preguntaLista(q))) return <Ronda salir={`#/m/${modulo.id}`} alTerminar={() => (cerrarRonda(), otra((n) => n + 1))} />;
  if (e.sesion && e.sesion.id !== id) return <OtraAMedias seguir={empezar} />;
  return <Arranque empezar={empezar} />;
}
function Arranque({ empezar }: { empezar: () => void }) {
  useEffect(empezar, []);
  return null;
}

function Resultado({ r, repetir }: { r: juego.ResumenPractica; repetir: () => void }) {
  const e = usarEstado();
  const l = buscarLeccion(r.id)!;
  const s = siguiente(e, indice);
  const sigue =
    s.tipo === 'leccion'
      ? { href: `#/leer/${leccionDe(s.modulo, s.nivel).id}`, texto: `Seguir con «${leccionDe(s.modulo, s.nivel).titulo}»` }
      : s.tipo === 'examen'
        ? { href: `#/examen/${s.modulo.id}`, texto: 'Presentar el examen del módulo' }
        : { href: '#/', texto: 'Volver a la pista' };
  const falladas = r.total - r.primera;
  return (
    <div class="hoja resultado">
      <Vuelta pct={r.pct} ancho={180} />
      <Titulo pestana="Práctica terminada">{r.pct === 100 ? 'Vuelta limpia' : 'Práctica terminada'}</Titulo>
      <p class="entrada">
        Acertaste {r.primera} de {r.total} a la primera en «{l.leccion.titulo}».
      </p>
      <p>
        {r.puntos > 0 ? `Sumaste ${plural(r.puntos, 'punto', 'puntos')}${r.extra ? `, con ${r.extra} por no fallar ninguna` : ''}. ` : 'Ya tenías los puntos de esta lección. '}
        {falladas > 0 && `${falladas === 1 ? 'La que fallaste vuelve' : `Las ${falladas} que fallaste vuelven`} mañana en el repaso.`}
      </p>
      <div class="acciones">
        <a class="boton" href={sigue.href}>
          {sigue.texto}
        </a>
        <button class="boton suave" onClick={repetir}>
          Practicar otra vez
        </button>
      </div>
    </div>
  );
}

export function Repaso() {
  const e = usarEstado();
  const [libre, ponerLibre] = useState<string[] | null>(null);
  const [, otra] = useState(0);
  const hoy = diaDe(Date.now());
  const toca = pendientes(e, indice, hoy);
  const enCurso = e.sesion?.tipo === 'repaso' ? e.sesion : null;
  const ids = enCurso ? enCurso.cola : (libre ?? toca);
  const carga = usarModulos(ids.map(moduloDePregunta).filter((m) => indice.some((x) => x.id === m)));
  const [quiere, querer] = useState(false);
  useEffect(() => () => void (resumen = null), []);

  const empezar = (lista: string[]) => {
    ponerLibre(null);
    querer(false);
    cambiar((x) => juego.empezarRepaso(x, lista, semillaNueva()));
  };
  if (resumen?.id === 'repaso') {
    const r = resumen;
    return (
      <div class="hoja resultado">
        <Vuelta pct={r.pct} ancho={180} />
        <Titulo pestana="Repaso terminado">Repaso terminado</Titulo>
        <p class="entrada">
          Acertaste {r.primera} de {r.total} a la primera.{r.puntos > 0 && ` Sumaste ${plural(r.puntos, 'punto', 'puntos')}.`}
        </p>
        <p>{toca.length ? `Todavía te ${toca.length === 1 ? 'queda' : 'quedan'} ${plural(toca.length, 'pregunta', 'preguntas')} para hoy.` : 'Terminaste lo de hoy. Lo que acertaste a tiempo volverá más adelante, cada vez con más días de por medio.'}</p>
        <div class="acciones">
          {toca.length > 0 && (
            <button class="boton" onClick={() => ((resumen = null), empezar(toca))}>
              Repasar otra ronda
            </button>
          )}
          <a class={toca.length ? 'boton suave' : 'boton'} href="#/">
            Volver a la pista
          </a>
        </div>
      </div>
    );
  }
  if (enCurso && carga.estado === 'listo' && enCurso.cola.every((q) => preguntaLista(q))) return <Ronda salir="#/" alTerminar={() => (cerrarRonda(), otra((n) => n + 1))} />;
  if ((enCurso || quiere) && carga.estado !== 'listo') return <Espera carga={carga} que="el repaso" />;
  if (quiere && e.sesion) return <OtraAMedias seguir={() => empezar(ids)} />;
  if (quiere) return <Arranque empezar={() => empezar(ids)} />;
  return <PortadaRepaso toca={toca} hoy={hoy} empezar={(l) => (ponerLibre(l), querer(true))} />;
}

function PortadaRepaso({ toca, hoy, empezar }: { toca: string[]; hoy: number; empezar: (l: string[] | null) => void }) {
  const e = usarEstado();
  const vistas = Object.keys(e.preguntas).length;
  const libres = paraPracticar(e, indice).slice(0, juego.POR_REPASO);
  const proximas = Object.values(e.preguntas).filter((m) => m.caja < 5 && m.toca > hoy);
  const proxima = proximas.length ? Math.min(...proximas.map((m) => m.toca)) - hoy : 0;
  return (
    <div class="hoja">
      <Titulo pestana="Repaso">{toca.length ? `Hoy te ${toca.length === 1 ? 'toca' : 'tocan'} ${plural(toca.length, 'pregunta', 'preguntas')}` : 'Repaso'}</Titulo>
      {!vistas ? (
        <>
          <p class="entrada">Aquí vuelve lo que ya practicaste, justo antes de que se te olvide. Haz tu primera lección y mañana tendrás algo que repasar.</p>
          <a class="boton" href="#/">
            Elegir una lección
          </a>
        </>
      ) : (
        <>
          <p class="entrada">
            {toca.length
              ? `Se repasan de a ${juego.POR_REPASO}. Fallar no cuesta vidas${e.ajustes.vidas ? ` y con ${juego.ACIERTOS_POR_VIDA} aciertos recuperas una` : ''}.`
              : `Estás al día. ${proxima ? `Lo próximo llega ${proxima === 1 ? 'mañana' : `en ${proxima} días`}.` : ''} Si quieres, practica sin esperar.`}
          </p>
          <div class="acciones">
            {toca.length > 0 ? (
              <button class="boton grande" onClick={() => empezar(null)}>
                Empezar el repaso
              </button>
            ) : (
              <button class="boton" onClick={() => empezar(libres)}>
                Practicar lo que más me cuesta
              </button>
            )}
          </div>
        </>
      )}
      <h2>Cómo funciona</h2>
      <p>Lo que fallas vuelve al día siguiente. Cada vez que lo aciertas a tiempo, tarda más en volver: 3, 7 y 16 días. Al cuarto acierto seguido se da por aprendido.</p>
    </div>
  );
}
