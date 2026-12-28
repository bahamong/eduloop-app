import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from 'preact/hooks';
import type { Pregunta, Respuesta } from '../nucleo/tipos.ts';
import { desordenar, generador, semillaDe } from '../nucleo/azar.ts';
import { corregir } from '../nucleo/corregir.ts';
import { Icono, Rico } from './basicos.tsx';

interface Props<T extends Pregunta['tipo']> {
  p: Extract<Pregunta, { tipo: T }>;
  valor: Respuesta | undefined;
  cambiar: (r: Respuesta | undefined) => void;
  orden: number[];
  /** Ya se corrigió: no se puede mover nada y se marca lo que está bien y lo que no. */
  revisada: boolean;
}

function Opcion({ p, valor, cambiar, orden, revisada }: Props<'opcion'>) {
  const nombre = useId();
  useEffect(() => {
    if (revisada) return;
    const f = (ev: KeyboardEvent) => {
      const i = Number(ev.key) - 1;
      if (ev.ctrlKey || ev.metaKey || ev.altKey || !(i in orden)) return;
      cambiar(orden[i]!);
    };
    addEventListener('keydown', f);
    return () => removeEventListener('keydown', f);
  }, [revisada, p.id]);
  return (
    <div class="opciones">
      {orden.map((o, i) => {
        const marca = !revisada ? '' : o === p.correcta ? 'bien' : o === valor ? 'mal' : 'otra';
        return (
          <label key={o} class={`opcion ${marca}`}>
            <input type="radio" name={nombre} checked={valor === o} disabled={revisada} onChange={() => cambiar(o)} />
            <kbd aria-hidden="true">{i + 1}</kbd>
            <Rico html={p.opciones[o]!} />
            {marca === 'bien' && <Icono n="bien" />}
            {marca === 'mal' && <Icono n="mal" />}
            {marca && marca !== 'otra' && <span class="oculto">{marca === 'bien' ? '(respuesta correcta)' : '(tu respuesta)'}</span>}
          </label>
        );
      })}
    </div>
  );
}

function Ordenar({ p, valor, cambiar, orden, revisada }: Props<'ordenar'>) {
  const lista = Array.isArray(valor) && valor.length === p.pasos.length ? valor : orden;
  const caja = useRef<HTMLOListElement>(null);
  const [cogido, coger] = useState<number | null>(null);
  const [voz, decir] = useState('');
  const antes = useRef(new Map<string, number>());
  const enfocar = useRef<string>('');

  const mover = (de: number, a: number) => {
    if (a < 0 || a >= lista.length || a === de) return;
    const n = [...lista];
    n.splice(a, 0, ...n.splice(de, 1));
    cambiar(n);
  };
  const conBoton = (i: number, paso: number) => {
    enfocar.current = `${lista[i]}:${paso}`;
    mover(i, i + paso);
    decir(`Ahora está en el puesto ${i + paso + 1} de ${lista.length}`);
  };
  // Los que cambian de puesto se deslizan desde donde estaban, para poder seguirlos con la vista.
  useLayoutEffect(() => {
    const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
    for (const li of caja.current!.children as HTMLCollectionOf<HTMLElement>) {
      const k = li.dataset.k!;
      const y = li.offsetTop;
      const previo = antes.current.get(k);
      if (previo !== undefined && previo !== y && !quieto && Number(k) !== cogido) li.animate([{ transform: `translateY(${previo - y}px)` }, { transform: 'none' }], { duration: 160, easing: 'ease-out' });
      antes.current.set(k, y);
    }
    if (enfocar.current) {
      const [k, paso] = enfocar.current.split(':');
      enfocar.current = '';
      const li = caja.current!.querySelector(`[data-k="${k}"]`)!;
      const b = li.querySelector<HTMLButtonElement>(`[data-paso="${paso}"]`)!;
      (b.disabled ? li.querySelector<HTMLButtonElement>('button:not(:disabled)')! : b).focus();
    }
  });
  const arrastrar = (ev: PointerEvent, k: number) => {
    if (revisada || ev.button !== 0) return;
    ev.preventDefault();
    const asa = ev.currentTarget as HTMLElement;
    asa.setPointerCapture(ev.pointerId);
    coger(k);
  };
  const seguir = (ev: PointerEvent) => {
    if (cogido === null) return;
    const filas = [...caja.current!.children] as HTMLElement[];
    const de = lista.indexOf(cogido);
    const y = ev.clientY - caja.current!.getBoundingClientRect().top;
    // Cambia de puesto al pasar la mitad de la fila vecina.
    let a = de;
    filas.forEach((f, i) => {
      const medio = f.offsetTop - caja.current!.offsetTop + f.offsetHeight / 2;
      if (i < de && y < medio) a = Math.min(a, i);
      if (i > de && y > medio) a = Math.max(a, i);
    });
    mover(de, a);
  };
  return (
    <>
      <p class="ayuda">Arrastra cada fila o usa los botones para moverla.</p>
      <ol class="ordenar" ref={caja}>
        {lista.map((k, i) => (
          <li key={k} data-k={k} class={`${cogido === k ? 'cogido' : ''} ${revisada ? (k === i ? 'bien' : 'mal') : ''}`}>
            <span class="asa" onPointerDown={(ev) => arrastrar(ev, k)} onPointerMove={seguir} onPointerUp={() => coger(null)} onPointerCancel={() => coger(null)}>
              <span class="puesto" aria-hidden="true">
                {i + 1}
              </span>
              <Rico html={p.pasos[k]!} />
              {!revisada && <Icono n="asa" />}
            </span>
            {!revisada && (
              <span class="mover">
                <button type="button" data-paso="-1" disabled={i === 0} onClick={() => conBoton(i, -1)} aria-label={`Subir: ${plano(p.pasos[k]!)}`}>
                  <Icono n="subir" />
                </button>
                <button type="button" data-paso="1" disabled={i === lista.length - 1} onClick={() => conBoton(i, 1)} aria-label={`Bajar: ${plano(p.pasos[k]!)}`}>
                  <Icono n="bajar" />
                </button>
              </span>
            )}
          </li>
        ))}
      </ol>
      <p class="oculto" role="status">
        {voz}
      </p>
    </>
  );
}

function Conectar({ p, valor, cambiar, orden, revisada }: Props<'conectar'>) {
  const n = p.pares.length;
  const r = Array.isArray(valor) && valor.length === n ? valor : Array<number>(n).fill(-1);
  const [toma, tomar] = useState<{ lado: 'i' | 'd'; k: number } | null>(null);
  const [voz, decir] = useState('');
  useEffect(() => tomar(null), [p.id, revisada]);
  const tocar = (lado: 'i' | 'd', k: number) => {
    if (revisada) return;
    const unido = lado === 'i' ? r[k]! >= 0 : r.includes(k);
    if (toma && toma.lado !== lado) {
      const [i, d] = lado === 'd' ? [toma.k, k] : [k, toma.k];
      const nuevo = r.map((x) => (x === d ? -1 : x));
      nuevo[i] = d;
      cambiar(nuevo);
      tomar(null);
      decir(`Unidos: ${plano(p.pares[i]![0])} con ${plano(p.pares[d]![1])}`);
    } else if (toma?.k === k) tomar(null);
    else if (unido && !toma) {
      const nuevo = r.map((x, i) => ((lado === 'i' ? i === k : x === k) ? -1 : x));
      cambiar(nuevo.every((x) => x < 0) ? undefined : nuevo);
      tomar({ lado, k });
      decir('Unión deshecha');
    } else tomar({ lado, k });
  };
  const boton = (lado: 'i' | 'd', k: number, texto: string) => {
    const i = lado === 'i' ? k : r.indexOf(k);
    const pareja = i >= 0 && r[i]! >= 0 ? (lado === 'i' ? p.pares[r[i]!]![1] : p.pares[i]![0]) : '';
    const marca = !revisada || !pareja ? '' : p.pares[r[i]!]![1] === p.pares[i]![1] ? 'bien' : 'mal';
    return (
      <button type="button" key={k} class={`${pareja ? 'unido' : ''} ${marca}`} aria-pressed={toma?.lado === lado && toma.k === k} disabled={revisada} onClick={() => tocar(lado, k)}>
        <span class="ficha" aria-hidden="true">
          {pareja ? i + 1 : ''}
        </span>
        <Rico html={texto} />
        {pareja && <span class="oculto">, unido con {plano(pareja)}</span>}
      </button>
    );
  };
  return (
    <>
      <p class="ayuda">Toca uno de la izquierda y luego su pareja. El número muestra qué va con qué.</p>
      <div class="conectar">
        <div role="group" aria-label="Elementos">
          {p.pares.map((x, k) => boton('i', k, x[0]))}
        </div>
        <div role="group" aria-label="Parejas">
          {orden.map((k) => boton('d', k, p.pares[k]![1]))}
        </div>
      </div>
      <p class="oculto" role="status">
        {voz}
      </p>
    </>
  );
}

function Clasificar({ p, valor, cambiar, orden, revisada }: Props<'clasificar'>) {
  const items = p.grupos.flatMap((g, i) => g.items.map((t) => ({ t, g: i })));
  const r = Array.isArray(valor) && valor.length === items.length ? valor : Array<number>(items.length).fill(-1);
  const nombre = useId();
  return (
    <div class="clasificar">
      {orden.map((k) => (
        <fieldset key={k} class={!revisada ? '' : r[k] === items[k]!.g ? 'bien' : 'mal'} disabled={revisada}>
          <legend>
            <Rico html={items[k]!.t} />
          </legend>
          <div class="grupos">
            {p.grupos.map((g, i) => (
              <label key={i} class={revisada && i === items[k]!.g ? 'es' : ''}>
                <input type="radio" name={`${nombre}-${k}`} checked={r[k] === i} onChange={() => cambiar(r.map((x, j) => (j === k ? i : x)))} />
                <Rico html={g.nombre} />
              </label>
            ))}
          </div>
        </fieldset>
      ))}
    </div>
  );
}

function Pista({ texto }: { texto: string }) {
  const [abierta, abrir] = useState(false);
  return abierta ? (
    <Rico como="p" class="pista-texto" html={texto} />
  ) : (
    <button type="button" class="enlace" onClick={() => abrir(true)}>
      Ver una pista
    </button>
  );
}

function Escribir({ p, valor, cambiar, revisada }: Props<'completar'> | Props<'calcular'>) {
  const bien = revisada && corregir(p, valor).bien;
  const numero = p.tipo === 'calcular';
  return (
    <div class="escribir">
      <label>
        <span>{numero ? 'Tu resultado' : 'La palabra que falta'}</span>
        <span class="campo">
          <input
            type="text"
            inputMode={numero ? 'decimal' : 'text'}
            autocomplete="off"
            autocapitalize="off"
            spellcheck={false}
            maxLength={60}
            value={typeof valor === 'string' ? valor : ''}
            readOnly={revisada}
            class={revisada ? (bien ? 'bien' : 'mal') : ''}
            onInput={(ev) => cambiar(ev.currentTarget.value.trim() ? ev.currentTarget.value : undefined)}
          />
          {numero && p.unidad && <span class="unidad">{p.unidad}</span>}
        </span>
      </label>
      {!revisada && <Pista key={p.id} texto={p.pista} />}
    </div>
  );
}

const plano = (html: string) => html.replace(/<[^>]+>/g, '').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&');

/** Orden en que se muestran las piezas: siempre el mismo para una pregunta y una semilla. */
function ordenDe(p: Pregunta, semilla: number): number[] {
  const azar = generador(semillaDe(p.id) ^ semilla);
  switch (p.tipo) {
    case 'opcion':
      return desordenar(p.opciones.length, azar);
    case 'ordenar':
      return desordenar(p.pasos.length, azar);
    case 'conectar':
      return desordenar(p.pares.length, azar);
    case 'clasificar':
      return desordenar(p.grupos.reduce((s, g) => s + g.items.length, 0), azar);
    default:
      return [];
  }
}

/** ¿Ya hay algo que corregir? Ordenar siempre lo tiene: el orden que se ve. */
export function completa(p: Pregunta, r: Respuesta | undefined): boolean {
  if (p.tipo === 'ordenar') return true;
  if (r === undefined) return false;
  return !Array.isArray(r) || r.every((x) => x >= 0);
}
export const respuestaFinal = (p: Pregunta, r: Respuesta | undefined, semilla: number): Respuesta =>
  r ?? (p.tipo === 'ordenar' ? ordenDe(p, semilla) : '');

export function Ejercicio({ p, semilla, valor, cambiar, revisada }: { p: Pregunta; semilla: number; valor: Respuesta | undefined; cambiar: (r: Respuesta | undefined) => void; revisada: boolean }) {
  const orden = useMemo(() => ordenDe(p, semilla), [p.id, semilla]);
  const x = { valor, cambiar, orden, revisada };
  const enunciado = p.tipo === 'completar' ? p.enunciado.replace('___', '<span class="hueco" role="img" aria-label="espacio en blanco"></span>') : p.enunciado;
  return (
    <div class="ejercicio" role="group" aria-labelledby="enunciado">
      <h2 id="enunciado" tabIndex={-1} dangerouslySetInnerHTML={{ __html: enunciado }} />
      {p.tipo === 'opcion' && <Opcion p={p} {...x} />}
      {p.tipo === 'ordenar' && <Ordenar p={p} {...x} />}
      {p.tipo === 'conectar' && <Conectar p={p} {...x} />}
      {p.tipo === 'clasificar' && <Clasificar p={p} {...x} />}
      {(p.tipo === 'completar' || p.tipo === 'calcular') && <Escribir p={p as never} {...x} />}
    </div>
  );
}

/** La respuesta correcta en texto, para cuando no se ve en el propio ejercicio. */
export function Solucion({ p }: { p: Pregunta }) {
  switch (p.tipo) {
    case 'opcion':
      return <Rico como="p" html={`Respuesta: <strong>${p.opciones[p.correcta]}</strong>`} />;
    case 'ordenar':
      return (
        <ol>
          {p.pasos.map((t) => (
            <li key={t}>
              <Rico html={t} />
            </li>
          ))}
        </ol>
      );
    case 'conectar':
      return (
        <ul>
          {p.pares.map(([a, b]) => (
            <li key={a}>
              <Rico html={`<strong>${a}</strong>: ${b}`} />
            </li>
          ))}
        </ul>
      );
    case 'clasificar':
      return (
        <ul>
          {p.grupos.map((g) => (
            <li key={g.nombre}>
              <Rico html={`<strong>${g.nombre}</strong>: ${g.items.join('; ')}`} />
            </li>
          ))}
        </ul>
      );
    case 'completar':
      return <p>Respuesta: <strong>{p.respuestas[0]}</strong></p>;
    case 'calcular':
      return (
        <p>
          Respuesta: <strong>{p.valor.toLocaleString('es-CO')} {p.unidad}</strong>
        </p>
      );
  }
}
