import { indice, buscarLeccion, buscarModulo } from '../estado/curso.ts';
import { usarEstado } from '../estado/almacen.ts';
import { hayNube } from '../nube/config.ts';
import { diaDe } from '../nucleo/tiempo.ts';
import { modo } from '../plataforma/modo.ts';
import { esIphone, yaInstalada } from '../plataforma/instalar.ts';
import { abreGeneral, aprobado, avanceModulo, avanceTotal, GENERAL, leccionDe, pendientes, siguiente } from '../nucleo/progreso.ts';
import type { Estado } from '../nucleo/estado.ts';
import type { ModuloIndice } from '../nucleo/tipos.ts';
import { Pista } from '../componentes/Pista.tsx';
import { Icono, plural, Titulo } from '../componentes/basicos.tsx';

interface Paso {
  antes: string;
  titulo: string;
  boton: string;
  href: string;
  modulo: string;
}

function pasoSiguiente(e: Estado): Paso {
  const s = siguiente(e, indice);
  switch (s.tipo) {
    case 'retomar': {
      const { tipo, id, cola, total, pos } = e.sesion!;
      const faltan = tipo === 'examen' ? total - pos : cola.length;
      const l = buscarLeccion(id);
      const nombre = tipo === 'repaso' ? 'Tu repaso' : (l?.leccion.titulo ?? `Examen: ${buscarModulo(id)?.titulo ?? 'todo el curso'}`);
      return {
        antes: `Lo dejaste a medias. ${faltan ? `Te ${faltan === 1 ? 'queda' : 'quedan'} ${plural(faltan, 'pregunta', 'preguntas')}.` : 'Solo falta ver el resultado.'}`,
        titulo: nombre,
        boton: 'Retomar',
        href: tipo === 'repaso' ? '#/repaso' : `#/${tipo === 'examen' ? 'examen' : 'practicar'}/${id}`,
        modulo: l?.modulo.id ?? id,
      };
    }
    case 'leccion': {
      const l = leccionDe(s.modulo, s.nivel);
      const leida = (e.lecciones[l.id]?.leida ?? 0) > 0;
      return {
        antes: `Módulo ${s.modulo.numero}, nivel ${s.nivel === 'basico' ? 'básico' : 'avanzado'}`,
        titulo: l.titulo,
        boton: leida ? 'Practicar' : 'Leer la lección',
        href: `#/${leida ? 'practicar' : 'leer'}/${l.id}`,
        modulo: s.modulo.id,
      };
    }
    case 'examen':
      return { antes: `Módulo ${s.modulo.numero}: ya terminaste las dos lecciones`, titulo: `Examen de ${s.modulo.titulo.toLowerCase()}`, boton: 'Presentar el examen', href: `#/examen/${s.modulo.id}`, modulo: s.modulo.id };
    case 'general':
      return { antes: 'Terminaste los diez módulos', titulo: 'Examen general', boton: 'Cruzar la meta', href: `#/examen/${GENERAL}`, modulo: GENERAL };
    case 'fin':
      return { antes: 'Vuelta completa: aprobaste todo el curso', titulo: 'Ahora, que no se te olvide', boton: 'Ir al repaso', href: '#/repaso', modulo: '' };
  }
}

function Fila({ e, m }: { e: Estado; m: ModuloIndice }) {
  const a = avanceModulo(e, m);
  const [b, v] = m.lecciones;
  const pasos = [
    { nombre: 'Básico', dato: `${b.minutos} min`, hecho: a.basico, abre: true, href: `#/leer/${b.id}`, falta: '' },
    { nombre: 'Avanzado', dato: `${v.minutos} min`, hecho: a.avanzado, abre: a.abreAvanzado, href: `#/leer/${v.id}`, falta: 'termina el básico' },
    { nombre: 'Examen', dato: '10 preguntas', hecho: a.examen, abre: a.abreExamen, href: `#/examen/${m.id}`, falta: 'termina las dos lecciones' },
  ];
  return (
    <li class="fila">
      <span class={`dorsal plano ${a.examen ? 'aprobado' : a.pasos ? 'empezado' : 'nuevo'}`} aria-hidden="true">
        {m.numero}
      </span>
      <div class="fila-texto">
        <h3>
          <a href={`#/m/${m.id}`}>{m.titulo}</a>
        </h3>
        <p>{m.descripcion}</p>
      </div>
      <ul class="pasos">
        {pasos.map((p) => (
          <li key={p.nombre} class={p.hecho ? 'hecho' : p.abre ? 'abierto' : 'cerrado'}>
            {p.abre ? (
              <a href={p.href}>
                {p.hecho && <Icono n="bien" t={16} />}
                {p.nombre}
                <span class="oculto">
                  {' '}
                  de {m.titulo}
                  {p.hecho ? ', hecho' : ''}.{' '}
                </span>
                <small>{p.dato}</small>
              </a>
            ) : (
              <span>
                <Icono n="candado" t={16} />
                {p.nombre}
                <span class="oculto">, cerrado: {p.falta}</span>
              </span>
            )}
          </li>
        ))}
      </ul>
    </li>
  );
}

export function Inicio() {
  const e = usarEstado();
  const nuevo = !Object.keys(e.lecciones).length && !e.sesion;
  const paso = pasoSiguiente(e);
  const total = avanceTotal(e, indice);
  const porRepasar = pendientes(e, indice, diaDe(Date.now())).length;
  const abierto = abreGeneral(e, indice);
  return (
    <>
      <section class="velodromo">
        <div class="pista">
          <Pista e={e} indice={indice} actual={paso.modulo} />
          <div class="centro">
            {nuevo ? (
              <>
                <Titulo pestana="">El ciclo de vida del software, vuelta a vuelta</Titulo>
                <p>Diez módulos con lecciones cortas y ejercicios. {e.nube ? 'Tu avance se guarda en tu cuenta.' : 'Sin cuenta: tu avance queda en este equipo.'}</p>
                <a class="boton grande" href={paso.href}>
                  Empezar la lección 1
                </a>
                {hayNube && !e.nube && (
                  <a class="centro-cuenta" href="#/cuenta">
                    Ya tengo una cuenta
                  </a>
                )}
              </>
            ) : (
              <>
                <p class="centro-antes">{paso.antes}</p>
                <Titulo pestana="">{paso.titulo}</Titulo>
                <a class="boton grande" href={paso.href}>
                  {paso.boton}
                </a>
                <p class="centro-total">
                  Llevas {total.hechos} de {total.total} pasos del curso
                </p>
              </>
            )}
          </div>
        </div>
      </section>
      <div class="hoja ancha">
        {porRepasar > 0 && (
          <p class="franja">
            <span>
              Hoy te {porRepasar === 1 ? 'toca' : 'tocan'} <strong>{plural(porRepasar, 'pregunta', 'preguntas')}</strong> de repaso.
            </span>
            <a href="#/repaso">Repasar ahora</a>
          </p>
        )}
        {modo === 'web' && esIphone() && !yaInstalada() && (
          <p class="franja">
            <span>Tenla como aplicación en este iPhone, gratis.</span>
            <a href="#/iphone">Ver cómo</a>
          </p>
        )}
        <h2>Los diez módulos</h2>
        <p class="entrada">Empieza por el que quieras. Cada uno tiene dos lecciones y un examen que se aprueba con 60 %.</p>
        <ol class="filas">
          {indice.map((m) => (
            <Fila key={m.id} e={e} m={m} />
          ))}
          <li class="fila">
            <span class={`dorsal plano meta-fila ${aprobado(e, GENERAL) ? 'aprobado' : ''}`} aria-hidden="true" />
            <div class="fila-texto">
              <h3>Meta: examen general</h3>
              <p>{abierto ? 'Veinte preguntas de todo el curso.' : 'Veinte preguntas de todo el curso. Se abre cuando termines las diez lecciones básicas.'}</p>
            </div>
            <ul class="pasos">
              <li class={aprobado(e, GENERAL) ? 'hecho' : abierto ? 'abierto' : 'cerrado'}>
                {abierto ? (
                  <a href={`#/examen/${GENERAL}`}>
                    {aprobado(e, GENERAL) && <Icono n="bien" t={16} />}
                    Examen
                    <span class="oculto"> general{aprobado(e, GENERAL) ? ', aprobado' : ''}. </span>
                    <small>20 preguntas</small>
                  </a>
                ) : (
                  <span>
                    <Icono n="candado" t={16} />
                    Examen<span class="oculto"> general, cerrado</span>
                  </span>
                )}
              </li>
            </ul>
          </li>
        </ol>
      </div>
    </>
  );
}
