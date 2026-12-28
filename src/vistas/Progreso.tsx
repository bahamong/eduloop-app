import { indice } from '../estado/curso.ts';
import { usarEstado } from '../estado/almacen.ts';
import { avanceTotal, precision, racha, semana, temasDebiles } from '../nucleo/progreso.ts';
import { diaDe, fechaDeDia } from '../nucleo/tiempo.ts';
import { plural, Titulo, Vuelta } from '../componentes/basicos.tsx';

const dia = (d: number, largo: 'short' | 'long') => fechaDeDia(d).toLocaleDateString('es-CO', { weekday: largo, timeZone: 'UTC' });

/** Puntos de los últimos siete días. Una sola serie: las etiquetas van solo en hoy y en el día más alto. */
function Semana({ datos, hoy }: { datos: { dia: number; puntos: number }[]; hoy: number }) {
  const tope = Math.max(...datos.map((d) => d.puntos), 1);
  const alto = datos.findLast((d) => d.puntos === tope);
  return (
    <table class="semana">
      <caption>Puntos de los últimos siete días</caption>
      <thead>
        <tr>
          {datos.map((d) => (
            <th key={d.dia} scope="col">
              <span aria-hidden="true">{d.dia === hoy ? 'hoy' : dia(d.dia, 'short').replace('.', '')}</span>
              <span class="oculto">{d.dia === hoy ? 'hoy' : dia(d.dia, 'long')}</span>
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        <tr>
          {datos.map((d) => (
            <td key={d.dia} tabIndex={0} class={d.dia === hoy || d === alto ? 'con-dato' : ''}>
              <span class="columna" style={{ height: `${(d.puntos / tope) * 100}%` }}>
                <b>{d.puntos}</b>
              </span>
            </td>
          ))}
        </tr>
      </tbody>
    </table>
  );
}

const Falta = () => (
  <span class="nada">
    <span aria-hidden="true">–</span>
    <span class="oculto">pendiente</span>
  </span>
);

export function Progreso() {
  const e = usarEstado();
  const hoy = diaDe(Date.now());
  const t = avanceTotal(e, indice);
  const p = precision(e);
  const r = racha(e, hoy);
  const s = semana(e, hoy);
  const debiles = temasDebiles(e, indice);
  const titulo = e.perfil.nombre ? `El progreso de ${e.perfil.nombre}` : 'Tu progreso';
  if (p.pct === null)
    return (
      <div class="hoja">
        <Titulo pestana="Progreso">{titulo}</Titulo>
        <p class="entrada">Todavía no hay nada que medir. Cuando respondas tus primeros ejercicios verás aquí tus aciertos, tu racha y los temas que más te cuestan.</p>
        <a class="boton" href="#/">
          Elegir una lección
        </a>
      </div>
    );
  return (
    <div class="hoja">
      <Titulo pestana="Progreso">{titulo}</Titulo>
      <div class="marcador">
        <Vuelta pct={(t.hechos / t.total) * 100} ancho={150} />
        <p>
          <strong>{t.pct} % del curso</strong>
          {t.hechos} de {t.total} pasos, contando lecciones y exámenes.
        </p>
      </div>
      <dl class="cifras">
        <div>
          <dt>Puntos</dt>
          <dd>{e.puntos.toLocaleString('es-CO')}</dd>
        </div>
        <div>
          <dt>Aciertos</dt>
          <dd>{p.pct} %</dd>
          <dd class="nota">
            {p.a} de {p.a + p.f} respuestas
          </dd>
        </div>
        <div>
          <dt>Racha</dt>
          <dd>{plural(r, 'día', 'días')}</dd>
          {!e.dias[hoy] && r > 0 && <dd class="nota">Practica hoy para no perderla</dd>}
        </div>
      </dl>
      <Semana datos={s} hoy={hoy} />
      <h2>Lo que más te cuesta</h2>
      {debiles.length ? (
        <ul class="debiles">
          {debiles.map((d) => (
            <li key={d.modulo.id}>
              <a href={`#/m/${d.modulo.id}`}>{d.modulo.titulo}</a>
              <span>
                Fallaste {d.fallos} de {d.intentos} ({d.pct} %)
              </span>
            </li>
          ))}
        </ul>
      ) : (
        <p>Ningún módulo pasa del 30 % de fallos. Aparece aquí el que lo haga, con al menos cuatro respuestas.</p>
      )}
      <h2>Módulo por módulo</h2>
      <div class="tabla" tabIndex={0} role="region" aria-label="Avance por módulo">
        <table>
          <thead>
            <tr>
              <th scope="col">Módulo</th>
              <th scope="col">Básico</th>
              <th scope="col">Avanzado</th>
              <th scope="col">Examen</th>
            </tr>
          </thead>
          <tbody>
            {indice.map((m) => (
              <tr key={m.id}>
                <th scope="row">
                  <a href={`#/m/${m.id}`}>
                    {m.numero}. {m.corto}
                  </a>
                </th>
                {m.lecciones.map((l) => (
                  <td key={l.id}>{e.lecciones[l.id]?.hecha ? `${e.lecciones[l.id]!.mejor} %` : <Falta />}</td>
                ))}
                <td>{e.examenes[m.id] ? `${e.examenes[m.id]!.mejor} %` : <Falta />}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p class="nota">En las lecciones es el porcentaje de aciertos a la primera. En los exámenes, tu mejor resultado.</p>
    </div>
  );
}
