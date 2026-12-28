import { useEffect, useRef, useState } from 'preact/hooks';
import { buscarLeccion, leccionLista, usarModulos } from '../estado/curso.ts';
import { cambiar, usarEstado } from '../estado/almacen.ts';
import { avanceModulo } from '../nucleo/progreso.ts';
import { marcarLeida } from '../nucleo/juego.ts';
import { prepararVoz, type Voz } from '../plataforma/voz.ts';
import { Espera, Icono, plural, Titulo } from '../componentes/basicos.tsx';
import { NoEsta } from './NoEsta.tsx';
import { explicar } from '../nucleo/aviso.ts';

/** Lee el artículo bloque por bloque y marca el que va sonando. */
function Escuchar({ articulo }: { articulo: { current: HTMLElement | null } }) {
  const [sonando, ponerSonando] = useState(false);
  const [nota, ponerNota] = useState('');
  const voz = useRef<Voz | null>(null);
  const turno = useRef(0);
  const parar = () => {
    turno.current++;
    voz.current?.callar();
    articulo.current?.querySelector('.leyendo')?.classList.remove('leyendo');
    ponerSonando(false);
  };
  useEffect(() => parar, []);
  const empezar = async () => {
    const mio = ++turno.current;
    ponerNota('');
    ponerSonando(true);
    try {
      voz.current ??= await prepararVoz();
      if (voz.current.enInternet) ponerNota('La voz de este navegador se genera en Internet: el texto de la lección se envía a ese servicio. Tus datos no.');
      const bloques = articulo.current!.querySelectorAll<HTMLElement>(':scope > :is(p, h2, h3, blockquote, figure), :scope > :is(ul, ol) > li, :scope > aside > *, tr');
      for (const b of bloques) {
        if (mio !== turno.current) return;
        const texto = (b.querySelector('figcaption') ?? b).textContent?.replace(/\s+/g, ' ').trim();
        if (!texto) continue;
        b.classList.add('leyendo');
        b.scrollIntoView({ block: 'nearest', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
        await voz.current.hablar(b.tagName === 'TR' ? [...b.children].map((c) => c.textContent).join(': ') : texto);
        b.classList.remove('leyendo');
      }
      if (mio === turno.current) ponerSonando(false);
    } catch (e) {
      // En el teléfono, detener la voz también llega como un error.
      if (mio !== turno.current) return;
      parar();
      ponerNota(explicar(e));
    }
  };
  return (
    <div class="escuchar">
      <button class="boton suave" aria-pressed={sonando} onClick={() => (sonando ? parar() : void empezar())}>
        <Icono n={sonando ? 'alto' : 'voz'} /> {sonando ? 'Detener' : 'Escuchar'}
      </button>
      <p role="status">{nota}</p>
    </div>
  );
}

export function Leer({ id }: { id: string }) {
  const e = usarEstado();
  const r = buscarLeccion(id);
  const carga = usarModulos(r ? [r.modulo.id] : []);
  const articulo = useRef<HTMLElement>(null);
  const listo = carga.estado === 'listo' && r !== undefined;
  useEffect(() => {
    if (listo) cambiar((x) => marcarLeida(x, id, Date.now()));
  }, [listo, id]);
  if (!r) return <NoEsta />;
  const { modulo, leccion } = r;
  if (leccion.nivel === 'avanzado' && !avanceModulo(e, modulo).abreAvanzado)
    return (
      <div class="hoja">
        <Titulo pestana={leccion.titulo}>Esta lección todavía está cerrada</Titulo>
        <p class="entrada">«{leccion.titulo}» se apoya en el nivel básico. Termina primero «{modulo.lecciones[0].titulo}».</p>
        <a class="boton" href={`#/leer/${modulo.lecciones[0].id}`}>
          Ir al nivel básico
        </a>
      </div>
    );
  if (!listo) return <Espera carga={carga} que="la lección" />;
  const l = leccionLista(modulo.id, id)!;
  return (
    <>
      <div class="hoja">
        <p class="miga">
          <a href={`#/m/${modulo.id}`}>
            {modulo.numero}. {modulo.titulo}
          </a>
          , nivel {leccion.nivel === 'basico' ? 'básico' : 'avanzado'}
        </p>
        <Titulo pestana={leccion.titulo}>{leccion.titulo}</Titulo>
        <p class="entrada">{leccion.resumen}</p>
        <Escuchar articulo={articulo} />
        <article ref={articulo} class="lectura" dangerouslySetInnerHTML={{ __html: l.html }} />
        <section class="fuentes">
          <h2>Fuentes</h2>
          <ul>
            {l.fuentes.map((f) => (
              <li key={f.id}>
                {f.url ? (
                  <a href={f.url} target="_blank" rel="noreferrer">
                    {f.texto}
                  </a>
                ) : (
                  f.texto
                )}
              </li>
            ))}
          </ul>
        </section>
      </div>
      <div class="barra-accion">
        <a class="boton grande" href={`#/practicar/${id}`}>
          Practicar
        </a>
        <span>{plural(leccion.preguntas.length, 'ejercicio', 'ejercicios')} sobre lo que acabas de leer</span>
      </div>
    </>
  );
}
