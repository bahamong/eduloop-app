import { buscarModulo, indice } from '../estado/curso.ts';
import { usarEstado } from '../estado/almacen.ts';
import { APROBAR, avanceModulo } from '../nucleo/progreso.ts';
import { Icono, plural, Titulo, Vuelta } from '../componentes/basicos.tsx';
import { NoEsta } from './NoEsta.tsx';

export function Modulo({ id }: { id: string }) {
  const e = usarEstado();
  const m = buscarModulo(id);
  if (!m) return <NoEsta />;
  const a = avanceModulo(e, m);
  const ex = e.examenes[m.id];
  const sigue = indice[m.numero];
  const aMedias = e.sesion && e.sesion.tipo !== 'repaso' ? e.sesion.id : '';
  return (
    <div class="hoja">
      <header class="modulo-cabeza">
        <span class={`dorsal enorme ${a.examen ? 'aprobado' : a.pasos ? 'empezado' : 'nuevo'}`} aria-hidden="true">
          {m.numero}
        </span>
        <div>
          <Titulo pestana={m.titulo}>{m.titulo}</Titulo>
          <p class="entrada">{m.descripcion}</p>
        </div>
      </header>
      <h2>Al terminar podrás</h2>
      <ul class="objetivos">
        {m.objetivos.map((o) => (
          <li key={o}>{o}</li>
        ))}
      </ul>
      <h2 class="con-vuelta">
        El recorrido <Vuelta pct={(a.pasos / 3) * 100} texto={`${a.pasos} de 3 pasos hechos`} />
      </h2>
      <ol class="recorrido">
        {m.lecciones.map((l, i) => {
          const hecha = i ? a.avanzado : a.basico;
          const abre = i === 0 || a.abreAvanzado;
          const mejor = e.lecciones[l.id]?.mejor;
          return (
            <li key={l.id} class={hecha ? 'hecho' : abre ? '' : 'cerrado'}>
              <div>
                <h3>{l.titulo}</h3>
                <p>{l.resumen}</p>
                <p class="dato">
                  Nivel {i ? 'avanzado' : 'básico'}, unos {l.minutos} minutos, {plural(l.preguntas.length, 'ejercicio', 'ejercicios')}.
                  {hecha && ` Tu mejor marca: ${mejor} % a la primera.`}
                </p>
              </div>
              {abre ? (
                <div class="acciones">
                  <a class={hecha ? 'boton suave' : 'boton'} href={`#/leer/${l.id}`}>
                    {hecha ? 'Volver a leer' : 'Leer'}
                  </a>
                  {(hecha || aMedias === l.id || (e.lecciones[l.id]?.leida ?? 0) > 0) && (
                    <a class={hecha && aMedias !== l.id ? 'boton suave' : 'boton'} href={`#/practicar/${l.id}`}>
                      {aMedias === l.id ? 'Retomar la práctica' : 'Practicar'}
                    </a>
                  )}
                </div>
              ) : (
                <p class="candado">
                  <Icono n="candado" t={18} /> Se abre al terminar el nivel básico
                </p>
              )}
            </li>
          );
        })}
        <li class={a.examen ? 'hecho' : a.abreExamen ? '' : 'cerrado'}>
          <div>
            <h3>Examen del módulo</h3>
            <p>Diez preguntas de las dos lecciones, sin vidas. Los resultados salen al final.</p>
            <p class="dato">
              Se aprueba con {APROBAR} %.{ex && ` Tu mejor resultado: ${ex.mejor} % en ${plural(ex.intentos, 'intento', 'intentos')}.`}
            </p>
          </div>
          {a.abreExamen ? (
            <div class="acciones">
              <a class={a.examen && aMedias !== m.id ? 'boton suave' : 'boton'} href={`#/examen/${m.id}`}>
                {aMedias === m.id ? 'Retomar el examen' : ex ? 'Presentarlo otra vez' : 'Presentar el examen'}
              </a>
            </div>
          ) : (
            <p class="candado">
              <Icono n="candado" t={18} /> Se abre al terminar las dos lecciones
            </p>
          )}
        </li>
      </ol>
      {indice.length > 1 && (
        <nav class="pie-nav" aria-label="Otros módulos">
          <a href="#/">Ver toda la pista</a>
          {sigue && <a href={`#/m/${sigue.id}`}>Siguiente módulo: {sigue.titulo}</a>}
        </nav>
      )}
    </div>
  );
}
