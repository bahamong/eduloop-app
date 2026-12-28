import { useEffect, useLayoutEffect, useState } from 'preact/hooks';
import { buscarModulo, indice, moduloDePregunta, preguntaLista, usarModulos } from '../estado/curso.ts';
import { cambiar, usarEstado } from '../estado/almacen.ts';
import * as juego from '../nucleo/juego.ts';
import { abreGeneral, APROBAR, avanceModulo, GENERAL, hecha } from '../nucleo/progreso.ts';
import { completa, Ejercicio, Solucion } from '../componentes/Ejercicio.tsx';
import { Dialogo, Espera, Icono, plural, Rico, Titulo, Vuelta } from '../componentes/basicos.tsx';
import { OtraAMedias } from './Practica.tsx';
import { NoEsta } from './NoEsta.tsx';
import type { Pregunta, Respuesta } from '../nucleo/tipos.ts';

let resumen: juego.ResumenExamen | null = null;

export function Examen({ id }: { id: string }) {
  const e = usarEstado();
  const m = buscarModulo(id);
  const general = id === GENERAL && indice.length > 1;
  const s = e.sesion;
  const mio = s?.tipo === 'examen' && s.id === id ? s : null;
  const carga = usarModulos(mio ? mio.cola.map(moduloDePregunta).filter((x) => buscarModulo(x)) : general ? indice.map((x) => x.id) : m ? [m.id] : []);
  const [quiere, querer] = useState(false);
  const [, otra] = useState(0);
  useEffect(() => () => void (resumen = null), [id]);
  if (!m && !general) return <NoEsta />;
  const nombre = general ? 'Examen general' : `Examen de ${m!.titulo.toLowerCase()}`;
  const abierto = general ? abreGeneral(e, indice) : avanceModulo(e, m!).abreExamen;
  if (!abierto) {
    const faltan = general ? indice.filter((x) => !hecha(e, x.lecciones[0].id)) : [];
    return (
      <div class="hoja">
        <Titulo pestana={nombre}>{nombre}</Titulo>
        <p class="entrada">
          {general
            ? `Son veinte preguntas de todo el curso. Se abre cuando termines las lecciones básicas: te ${faltan.length === 1 ? 'falta' : 'faltan'} ${faltan.length}.`
            : 'Se abre cuando termines las dos lecciones del módulo.'}
        </p>
        {general && (
          <ul class="objetivos">
            {faltan.map((x) => (
              <li key={x.id}>
                <a href={`#/leer/${x.lecciones[0].id}`}>{x.lecciones[0].titulo}</a>
              </li>
            ))}
          </ul>
        )}
        <a class="boton" href={general ? '#/' : `#/m/${id}`}>
          {general ? 'Volver a la pista' : 'Ir al módulo'}
        </a>
      </div>
    );
  }
  if (resumen?.id === id) return <Resultado r={resumen} nombre={nombre} volver={general ? '#/' : `#/m/${id}`} otra={() => ((resumen = null), querer(false), otra((n) => n + 1))} />;
  const empezar = () => cambiar((x) => juego.empezarExamen(x, id, indice, Math.floor(Math.random() * 1e9)));
  if (mio || quiere) {
    if (carga.estado !== 'listo') return <Espera carga={carga} que="el examen" />;
    if (mio && mio.cola.every((q) => preguntaLista(q)))
      return (
        <Hoja
          nombre={nombre}
          entregar={() => {
            cambiar((x) => {
              const t = juego.terminarExamen(x, mio.cola.map((q) => preguntaLista(q)!), Date.now());
              resumen = t.resumen;
              return t.estado;
            });
            otra((n) => n + 1);
          }}
          salir={general ? '#/' : `#/m/${id}`}
        />
      );
    if (s && !mio) return <OtraAMedias seguir={empezar} />;
  }
  const antes = e.examenes[id];
  return (
    <div class="hoja">
      <Titulo pestana={nombre}>{nombre}</Titulo>
      <p class="entrada">
        {general ? 'Veinte preguntas, dos de cada módulo.' : 'Diez preguntas, cinco de cada lección.'} Se aprueba con {APROBAR} %.
      </p>
      <ul class="objetivos">
        <li>No hay límite de tiempo ni se pierden vidas.</li>
        <li>Puedes saltar preguntas y volver. La corrección sale al entregar.</li>
        <li>Si cierras, retomas donde ibas.</li>
      </ul>
      {antes && (
        <p>
          Llevas {plural(antes.intentos, 'intento', 'intentos')}. Tu mejor resultado es {antes.mejor} %.
        </p>
      )}
      <button class="boton grande" onClick={() => (s ? querer(true) : empezar())}>
        Empezar el examen
      </button>
    </div>
  );
}

function Hoja({ nombre, entregar, salir }: { nombre: string; entregar: () => void; salir: string }) {
  const e = usarEstado();
  const s = e.sesion!;
  const p = preguntaLista(s.cola[s.pos]!)!;
  const [preguntando, preguntar] = useState<'' | 'entregar' | 'salir'>('');
  const lista = (id: string) => {
    const q = preguntaLista(id)!;
    return s.respuestas[id] !== undefined && completa(q, s.respuestas[id]);
  };
  const vacias = s.cola.filter((q) => !lista(q)).length;
  const ultima = s.pos === s.total - 1;
  const mover = (n: number) => cambiar((x) => juego.irAPregunta(x, n));
  useLayoutEffect(() => {
    scrollTo(0, 0);
    document.title = `Pregunta ${s.pos + 1} | ${nombre}`;
    document.querySelector<HTMLElement>('#enunciado')?.focus({ preventScroll: true });
  }, [s.pos]);
  const poner = (r: Respuesta | undefined) => cambiar((x) => juego.anotarExamen(x, p.id, r));
  return (
    <form
      class="ronda"
      onSubmit={(ev) => {
        ev.preventDefault();
        if (ultima) preguntar('entregar');
        else mover(s.pos + 1);
      }}
    >
      <header class="ronda-cabeza">
        <button type="button" class="redondo" aria-label="Salir" onClick={() => preguntar('salir')}>
          <Icono n="cerrar" />
        </button>
        <h1 tabIndex={-1}>{nombre}</h1>
        <button type="button" class="enlace" onClick={() => preguntar('entregar')}>
          Entregar
        </button>
      </header>
      <nav class="preguntas" aria-label="Preguntas del examen">
        {s.cola.map((q, i) => (
          <button type="button" key={q} class={lista(q) ? 'lista' : ''} aria-current={i === s.pos ? 'step' : undefined} aria-label={`Pregunta ${i + 1}, ${lista(q) ? 'respondida' : 'sin responder'}`} onClick={() => mover(i)}>
            {i + 1}
          </button>
        ))}
      </nav>
      <div class="ronda-cuerpo">
        <Ejercicio key={p.id} p={p} semilla={s.semilla} valor={s.respuestas[p.id]} cambiar={poner} revisada={false} />
        {p.tipo === 'ordenar' && s.respuestas[p.id] === undefined && <p class="nota">Mueve al menos una fila para que cuente como respondida.</p>}
      </div>
      <div class="ronda-pie dos">
        <button type="button" class="boton suave" disabled={s.pos === 0} onClick={() => mover(s.pos - 1)}>
          Anterior
        </button>
        <button type="submit" class="boton">
          {ultima ? 'Entregar' : 'Siguiente'}
        </button>
      </div>
      <Dialogo abierto={preguntando === 'entregar'} titulo={vacias ? `Te ${vacias === 1 ? 'falta' : 'faltan'} ${plural(vacias, 'pregunta', 'preguntas')}` : '¿Entregar el examen?'} cerrar={() => preguntar('')}>
        <p>{vacias ? 'Lo que dejes sin responder cuenta como incorrecto.' : 'Respondiste todo. Después de entregar verás la corrección de cada pregunta.'}</p>
        <div class="acciones">
          <button type="button" class={vacias ? 'boton suave' : 'boton'} onClick={entregar}>
            {vacias ? 'Entregar así' : 'Entregar'}
          </button>
          <button
            type="button"
            class={vacias ? 'boton' : 'boton suave'}
            onClick={() => {
              preguntar('');
              if (vacias) mover(s.cola.findIndex((q) => !lista(q)));
            }}
          >
            {vacias ? 'Ir a la que falta' : 'Revisar antes'}
          </button>
        </div>
      </Dialogo>
      <Dialogo abierto={preguntando === 'salir'} titulo="¿Salir del examen?" cerrar={() => preguntar('')}>
        <p>Tus respuestas quedan guardadas y puedes retomarlo cuando quieras.</p>
        <div class="acciones">
          <a class="boton" href={salir}>
            Salir
          </a>
          <button type="button" class="boton suave" onClick={() => preguntar('')}>
            Seguir aquí
          </button>
        </div>
      </Dialogo>
    </form>
  );
}

function Revisada({ p, bien, respuesta, n }: { p: Pregunta; bien: boolean; respuesta: Respuesta | undefined; n: number }) {
  const tuya = respuesta === undefined ? 'La dejaste sin responder.' : p.tipo === 'opcion' ? `Respondiste: ${p.opciones[respuesta as number]}` : typeof respuesta === 'string' ? `Respondiste: ${respuesta.replace(/[<&]/g, (c) => (c === '<' ? '&lt;' : '&amp;'))}` : '';
  return (
    <li>
      <details class={bien ? 'bien' : 'mal'} open={!bien}>
        <summary>
          <Icono n={bien ? 'bien' : 'mal'} />
          <span>
            <span class="oculto">{bien ? 'Correcta: ' : 'Incorrecta: '}</span>
            {n}. <Rico html={p.enunciado} />
          </span>
        </summary>
        {!bien && tuya && <Rico como="p" class="tuya" html={tuya} />}
        <Solucion p={p} />
        <Rico como="p" html={p.explicacion} />
      </details>
    </li>
  );
}

function Resultado({ r, nombre, volver, otra }: { r: juego.ResumenExamen; nombre: string; volver: string; otra: () => void }) {
  const mal = r.total - r.bien;
  return (
    <div class="hoja resultado">
      <Vuelta pct={r.pct} ancho={180} />
      <Titulo pestana={`${nombre}: ${r.pct} %`}>{r.aprobado ? `Aprobado con ${r.pct} %` : `${r.pct} %: todavía no`}</Titulo>
      <p class="entrada">
        {nombre}: {r.bien} de {r.total} correctas.{' '}
        {r.aprobado ? (r.puntos ? `Sumaste ${plural(r.puntos, 'punto', 'puntos')}.` : '') : `Se aprueba con ${APROBAR} %. Mira abajo lo que falló, y vuelve a presentarlo cuando quieras.`}
      </p>
      <div class="acciones">
        <a class="boton" href={r.aprobado ? '#/' : volver}>
          {r.aprobado ? 'Volver a la pista' : 'Volver a las lecciones'}
        </a>
        <button class="boton suave" onClick={otra}>
          Presentarlo otra vez
        </button>
      </div>
      <h2>{mal ? `Lo que ${mal === 1 ? 'falló' : `falló: ${mal}`} y por qué` : 'Todas correctas'}</h2>
      <ol class="revision">
        {r.detalle.map((d, i) => (
          <Revisada key={d.id} n={i + 1} p={preguntaLista(d.id)!} bien={d.bien} respuesta={d.respuesta} />
        ))}
      </ol>
    </div>
  );
}
