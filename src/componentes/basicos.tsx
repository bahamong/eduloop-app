import type { ComponentChildren } from 'preact';
import { useEffect, useId, useLayoutEffect, useRef, useState } from 'preact/hooks';
import { alLlegar } from '../estado/rutas.ts';
import { reintentar, type Carga } from '../estado/curso.ts';

const TRAZOS = {
  pista: 'M8 6h8a6 6 0 0 1 0 12H8A6 6 0 0 1 8 6Z M12 4v4',
  repaso: 'M4 12a8 8 0 1 1 2.5 5.8 M4 19v-4.5h4.5',
  glosario: 'M5 4.5h11a3 3 0 0 1 3 3V20H8a3 3 0 0 1-3-3Z M9 9h6 M9 13h4',
  progreso: 'M5 20v-6 M12 20V5 M19 20v-9',
  ajustes: 'M4 8h9 M19 8h1 M4 16h1 M11 16h9 M16 5.5v5 M8 13.5v5',
  vida: 'M12 20S4 15 4 9.2A4.2 4.2 0 0 1 12 7a4.2 4.2 0 0 1 8 2.2C20 15 12 20 12 20Z',
  racha: 'M12 3c1 4 5 5.5 5 10a5 5 0 0 1-10 0c0-2 1-3 2-4 .5 1.5 1.5 2 2 2 0-3-.5-5 1-8Z',
  candado: 'M6 11h12v9H6Z M8.5 11V8a3.5 3.5 0 0 1 7 0v3',
  bien: 'M5 12.5 10 17.5 19 7',
  mal: 'M6.5 6.5 17.5 17.5 M17.5 6.5 6.5 17.5',
  cerrar: 'M6 6 18 18 M18 6 6 18',
  voz: 'M4 10v4h3.5L12 18V6L7.5 10Z M15.5 9.5a4 4 0 0 1 0 5 M18 7a8 8 0 0 1 0 10',
  alto: 'M7 7h10v10H7Z',
  subir: 'M6 14.5 12 8.5 18 14.5',
  bajar: 'M6 9.5 12 15.5 18 9.5',
  asa: 'M5 9h14 M5 15h14',
} as const;
export type NombreIcono = keyof typeof TRAZOS;

export const Icono = ({ n, t = 22 }: { n: NombreIcono; t?: number }) => (
  <svg class="icono" width={t} height={t} viewBox="0 0 24 24" aria-hidden="true" focusable="false">
    <path d={TRAZOS[n]} />
  </svg>
);

/** Texto con formato que viene del contenido del curso, ya compilado y sin código de terceros. */
export const Rico = ({ html, como: C = 'span', class: c }: { html: string; como?: 'span' | 'div' | 'p' | 'h2'; class?: string }) => (
  <C class={c} dangerouslySetInnerHTML={{ __html: html }} />
);

/** Encabezado de cada pantalla. Recibe el foco al llegar, para quien navega con teclado o lector. */
export function Titulo({ children, pestana }: { children: ComponentChildren; pestana: string }) {
  useEffect(() => {
    document.title = pestana ? `${pestana} | EduLoop` : 'EduLoop: el ciclo de vida del software';
    alLlegar();
  }, [pestana]);
  return <h1 tabIndex={-1}>{children}</h1>;
}

/** La pista en pequeño: muestra qué parte de la vuelta va hecha. */
export function Vuelta({ pct, texto, ancho = 44 }: { pct: number; texto?: string; ancho?: number }) {
  return (
    <svg class="vuelta" width={ancho} height={ancho * 0.6} viewBox="0 0 50 30" role={texto ? 'img' : undefined} aria-label={texto} aria-hidden={texto ? undefined : 'true'}>
      <path class="vuelta-pista" d="M15 4H35A11 11 0 0 1 35 26H15A11 11 0 0 1 15 4Z" />
      {pct > 0 && <path class="vuelta-hecha" pathLength={100} style={{ strokeDasharray: `${Math.min(100, pct)} 100` }} d="M15 4H35A11 11 0 0 1 35 26H15A11 11 0 0 1 15 4Z" />}
    </svg>
  );
}

export function Espera({ carga, que }: { carga: Carga; que: string }) {
  const [tarda, ponerTarda] = useState(false);
  const [sigue, ponerSigue] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => ponerTarda(true), 300);
    return () => clearTimeout(t);
  }, []);
  if (carga.estado === 'error')
    return (
      <div class="aviso" role="alert">
        <h1 tabIndex={-1}>No se pudo abrir {que}</h1>
        <p>Parece que no hay conexión y esta parte todavía no se había guardado en tu equipo. Revisa la red y toca Reintentar.</p>
        <button class="boton" onClick={() => void reintentar().then((hay) => ponerSigue(!hay))}>
          Reintentar
        </button>
        {sigue && <p>Todavía no hay conexión.</p>}
      </div>
    );
  return (
    <div class="espera" role="status">
      {tarda && `Abriendo ${que}…`}
    </div>
  );
}

export function Dialogo({ abierto, titulo, cerrar, children }: { abierto: boolean; titulo: string; cerrar: () => void; children: ComponentChildren }) {
  const r = useRef<HTMLDialogElement>(null);
  const id = useId();
  // Antes de pintar: si se cerrara después, por un instante taparía lo nuevo y se perdería lo que se escriba.
  useLayoutEffect(() => {
    const d = r.current!;
    if (abierto && !d.open) d.showModal();
    if (!abierto && d.open) d.close();
  }, [abierto]);
  return (
    <dialog ref={r} aria-labelledby={id} onClose={cerrar} onClick={(e) => e.target === r.current && r.current!.close()}>
      <div class="dialogo">
        <h2 id={id}>{titulo}</h2>
        {children}
      </div>
    </dialog>
  );
}

export const plural = (n: number, uno: string, varios: string) => `${n.toLocaleString('es-CO')} ${n === 1 ? uno : varios}`;
