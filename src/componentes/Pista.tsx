import type { Estado } from '../nucleo/estado.ts';
import type { ModuloIndice } from '../nucleo/tipos.ts';
import { abreGeneral, aprobado, avanceModulo, GENERAL } from '../nucleo/progreso.ts';

interface Medidas {
  w: number;
  h: number;
  /** Mitad del ancho de la pista. */
  a: number;
  margenX: number;
  margenY: number;
}
const ANCHA: Medidas = { w: 1100, h: 440, a: 34, margenX: 150, margenY: 66 };
const ALTA: Medidas = { w: 360, h: 560, a: 27, margenX: 34, margenY: 34 };

/** Punto de la vuelta (0 a 1), en el sentido del reloj, y la dirección hacia afuera de la pista. */
export function punto(s: number, m: Medidas): { x: number; y: number; nx: number; ny: number } {
  const alta = m.h > m.w;
  // Se calcula acostada, empezando en la mitad de la curva izquierda, y se gira si la pista va de pie.
  const L = (alta ? m.h : m.w) - 2 * (alta ? m.margenY : m.margenX);
  const D = (alta ? m.w : m.h) - 2 * (alta ? m.margenX : m.margenY);
  const r = D / 2;
  const recta = L - D;
  const curva = Math.PI * r;
  let d = (((s % 1) + 1) % 1) * (2 * recta + 2 * curva);
  let x: number, y: number, nx: number, ny: number;
  const enCurva = (cx: number, ang: number) => [(nx = Math.cos(ang)), (ny = Math.sin(ang)), (x = cx + r * nx), (y = r * ny)];
  if (d < curva / 2) enCurva(-recta / 2, Math.PI + d / r);
  else if ((d -= curva / 2) < recta) [x, y, nx, ny] = [-recta / 2 + d, -r, 0, -1];
  else if ((d -= recta) < curva) enCurva(recta / 2, -Math.PI / 2 + d / r);
  else if ((d -= curva) < recta) [x, y, nx, ny] = [recta / 2 - d, r, 0, 1];
  else enCurva(-recta / 2, Math.PI / 2 + (d - recta) / r);
  return alta ? { x: m.w / 2 - y!, y: m.h / 2 + x!, nx: -ny!, ny: nx! } : { x: m.w / 2 + x!, y: m.h / 2 + y!, nx: nx!, ny: ny! };
}

/** Junta los módulos seguidos en un solo tramo, para que la línea salga sin cortes. */
function seguidos(hechos: boolean[]): [number, number][] {
  const r: [number, number][] = [];
  hechos.forEach((si, i) => {
    const ultimo = r[r.length - 1];
    if (si && ultimo?.[1] === i) ultimo[1] = i + 1;
    else if (si) r.push([i, i + 1]);
  });
  return r;
}

/** Tramo de un carril, desplazado `e` hacia afuera del centro de la pista. */
function tramo(desde: number, hasta: number, e: number, m: Medidas): string {
  const pasos = Math.ceil((hasta - desde) * 160);
  let d = '';
  for (let i = 0; i <= pasos; i++) {
    const p = punto(desde + ((hasta - desde) * i) / pasos, m);
    d += `${i ? 'L' : 'M'}${(p.x + p.nx * e).toFixed(1)} ${(p.y + p.ny * e).toFixed(1)}`;
  }
  return d;
}

function Dibujo({ m, clase, avances }: { m: Medidas; clase: string; avances: { basico: boolean; avanzado: boolean }[] }) {
  const n = avances.length;
  const meta = punto(0, m);
  const lado = m.a / 3;
  return (
    <svg class={`pista-dibujo ${clase}`} viewBox={`0 0 ${m.w} ${m.h}`} aria-hidden="true" focusable="false">
      <path class="pista-suelo" d={`${tramo(0, 1, 0, m)}Z`} style={{ strokeWidth: m.a * 2 }} />
      <path class="pista-raya" d={`${tramo(0, 1, 0, m)}Z`} />
      {(['basico', 'avanzado'] as const).map((nivel) =>
        seguidos(avances.map((a) => a[nivel])).map(([i, j]) => (
          <path key={`${nivel}${i}`} class={`pista-${nivel}`} d={tramo(i / n, j / n, nivel === 'basico' ? -m.a / 2 : m.a / 2, m)} style={{ strokeWidth: m.a - 5 }} />
        )),
      )}
      <g transform={`translate(${meta.x} ${meta.y}) rotate(${m.h > m.w ? 90 : 0})`}>
        {Array.from({ length: 12 }, (_, i) => (
          <rect class={(i + Math.floor(i / 6)) % 2 ? 'meta-a' : 'meta-b'} x={-m.a + (i % 6) * lado} y={i < 6 ? -lado : 0} width={lado} height={lado} />
        ))}
      </g>
    </svg>
  );
}

/** El mapa del curso. Carril de adentro: nivel básico. Carril de afuera: nivel avanzado. */
export function Pista({ e, indice, actual }: { e: Estado; indice: ModuloIndice[]; actual: string }) {
  const avances = indice.map((m) => avanceModulo(e, m));
  const n = indice.length;
  const abierto = abreGeneral(e, indice);
  const donde = (s: number) => {
    const g = punto(s, ANCHA);
    const c = punto(s, ALTA);
    return {
      '--gx': `${(g.x / ANCHA.w) * 100}%`, '--gy': `${(g.y / ANCHA.h) * 100}%`,
      '--cx': `${(c.x / ALTA.w) * 100}%`, '--cy': `${(c.y / ALTA.h) * 100}%`,
    };
  };
  return (
    <>
      <Dibujo m={ANCHA} clase="ancha" avances={avances} />
      <Dibujo m={ALTA} clase="alta" avances={avances} />
      <ol class="dorsales" aria-label="Módulos del curso">
        {indice.map((m, i) => {
          const a = avances[i]!;
          const s = (i + 0.5) / n;
          const { nx, ny } = punto(s, ANCHA);
          const lado = Math.abs(ny) > 0.95 ? (ny < 0 ? 'arriba' : 'abajo') : nx < 0 ? 'izquierda' : 'derecha';
          const estado = a.examen ? 'aprobado' : a.pasos ? 'empezado' : 'nuevo';
          const texto = a.examen ? 'examen aprobado' : a.avanzado && a.basico ? 'lecciones completas' : a.basico ? 'básico completo' : 'sin empezar';
          return (
            <li key={m.id} style={donde(s)}>
              <a class={`dorsal ${estado}`} href={`#/m/${m.id}`} aria-current={m.id === actual ? 'step' : undefined} aria-label={`${m.numero}. ${m.titulo}, ${texto}`}>
                {m.numero}
              </a>
              <span class={`dorsal-nombre ${lado}`} aria-hidden="true">
                {m.corto}
              </span>
            </li>
          );
        })}
        <li class="meta" style={donde(0)}>
          <a href={`#/examen/${GENERAL}`} aria-label={`Meta: examen general, ${aprobado(e, GENERAL) ? 'aprobado' : abierto ? 'disponible' : 'se abre al terminar las lecciones básicas'}`}>
            Meta
          </a>
        </li>
      </ol>
    </>
  );
}
