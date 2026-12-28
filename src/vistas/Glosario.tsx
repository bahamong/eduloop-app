import { useMemo, useState } from 'preact/hooks';
import glosario from 'virtual:glosario';
import { buscarLeccion } from '../estado/curso.ts';
import { normalizar } from '../nucleo/corregir.ts';
import { plural, Rico, Titulo } from '../componentes/basicos.tsx';

const terminos = glosario
  .filter((t) => buscarLeccion(t.leccion))
  .map((t) => ({ ...t, clave: normalizar(t.termino), todo: normalizar(`${t.termino} ${t.definicion.replace(/<[^>]+>/g, ' ')}`) }));

export function Glosario() {
  const [texto, poner] = useState('');
  const q = normalizar(texto);
  // Primero los que empiezan así, luego los que lo contienen en el nombre y al final en la definición.
  const lista = useMemo(() => {
    if (!q) return terminos;
    const nota = (t: (typeof terminos)[number]) => (t.clave.startsWith(q) ? 0 : t.clave.includes(q) ? 1 : 2);
    return terminos.filter((t) => t.todo.includes(q)).sort((a, b) => nota(a) - nota(b));
  }, [q]);
  let letra = '';
  return (
    <div class="hoja">
      <Titulo pestana="Glosario">Glosario</Titulo>
      <label class="buscar">
        <span>Buscar un término</span>
        <input type="search" value={texto} onInput={(e) => poner(e.currentTarget.value)} placeholder="Por ejemplo: acoplamiento" autocomplete="off" enterkeyhint="search" />
      </label>
      <p class="nota" role="status">
        {q ? plural(lista.length, 'resultado', 'resultados') : `${terminos.length} términos del curso`}
      </p>
      {lista.length === 0 && <p>No hay nada con «{texto.trim()}». Prueba con una palabra más corta o con el término en inglés.</p>}
      <dl class="glosario">
        {lista.map((t) => {
          const l = t.clave[0]!.toUpperCase();
          const nueva = !q && l !== letra;
          letra = l;
          return (
            <div key={t.termino} class={nueva ? 'nueva' : ''} data-letra={nueva ? l : undefined}>
              <dt>{t.termino}</dt>
              <dd>
                <Rico html={t.definicion} /> <a href={`#/leer/${t.leccion}`}>Ver «{buscarLeccion(t.leccion)!.leccion.titulo}»</a>
              </dd>
            </div>
          );
        })}
      </dl>
    </div>
  );
}
