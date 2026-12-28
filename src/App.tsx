import type { ComponentType } from 'preact';
import { useEffect, useState } from 'preact/hooks';
import { olvidarProblema, usarEstado, ver, verProblema } from './estado/almacen.ts';
import { indice } from './estado/curso.ts';
import { usarRuta, type Vista } from './estado/rutas.ts';
import { racha } from './nucleo/progreso.ts';
import { diaDe } from './nucleo/tiempo.ts';
import { vidasAlDia } from './nucleo/vidas.ts';
import { seguirSistema, vestir } from './plataforma/apariencia.ts';
import { alHaberVersion } from './plataforma/sinConexion.ts';
import { Espera, Icono, plural, Vuelta, type NombreIcono } from './componentes/basicos.tsx';
import { Inicio } from './vistas/Inicio.tsx';
import { Modulo } from './vistas/Modulo.tsx';
import { Leer } from './vistas/Leer.tsx';
import { NoEsta } from './vistas/NoEsta.tsx';

type Pantalla = ComponentType<{ id: string }>;
const enseguida: Partial<Record<Vista, Pantalla>> = { inicio: Inicio, m: Modulo, leer: Leer, nada: NoEsta };
// Lo demás se baja cuando se abre.
const despues: Partial<Record<Vista, () => Promise<Pantalla>>> = {
  practicar: () => import('./vistas/Practica.tsx').then((m) => m.Practicar),
  repaso: () => import('./vistas/Practica.tsx').then((m) => m.Repaso),
  examen: () => import('./vistas/Examen.tsx').then((m) => m.Examen),
  glosario: () => import('./vistas/Glosario.tsx').then((m) => m.Glosario),
  progreso: () => import('./vistas/Progreso.tsx').then((m) => m.Progreso),
  ajustes: () => import('./vistas/Ajustes.tsx').then((m) => m.Ajustes),
  cuenta: () => import('./vistas/Cuenta.tsx').then((m) => m.Cuenta),
  iphone: () => import('./vistas/Iphone.tsx').then((m) => m.Iphone),
  acerca: () => import('./vistas/Acerca.tsx').then((m) => m.Acerca),
};

function Contenido({ vista, id }: { vista: Vista; id: string }) {
  const [, tocar] = useState(0);
  const [fallo, ponerFallo] = useState(false);
  const V = enseguida[vista];
  useEffect(() => {
    if (V) return;
    let vivo = true;
    ponerFallo(false);
    despues[vista]!().then(
      (c) => {
        enseguida[vista] = c;
        if (vivo) tocar((n) => n + 1);
      },
      () => vivo && ponerFallo(true),
    );
    return () => void (vivo = false);
  }, [vista]);
  if (V) return <V key={`${vista}/${id}`} id={id} />;
  return <Espera key={vista} carga={{ estado: fallo ? 'error' : 'cargando' }} que="esta pantalla" />;
}

const MENU: { vista: Vista; href: string; texto: string; icono: NombreIcono }[] = [
  { vista: 'inicio', href: '#/', texto: 'Pista', icono: 'pista' },
  { vista: 'repaso', href: '#/repaso', texto: 'Repaso', icono: 'repaso' },
  { vista: 'glosario', href: '#/glosario', texto: 'Glosario', icono: 'glosario' },
  { vista: 'progreso', href: '#/progreso', texto: 'Progreso', icono: 'progreso' },
  { vista: 'ajustes', href: '#/ajustes', texto: 'Ajustes', icono: 'ajustes' },
];

function Problema() {
  const p = verProblema();
  if (!p) return null;
  const texto = {
    'sin-guardar': 'Este navegador no deja guardar tu avance: se perderá al cerrar. Sal del modo privado o libera espacio en el equipo.',
    recuperado: 'Los datos guardados estaban dañados. Recuperamos la última copia buena.',
    danado: 'Los datos guardados estaban dañados y no había una copia. Si tienes un archivo de progreso, ábrelo en Ajustes.',
  }[p];
  return (
    <div class="tira" role="alert">
      <p>{texto}</p>
      {p !== 'sin-guardar' && (
        <button class="enlace" onClick={olvidarProblema}>
          Entendido
        </button>
      )}
    </div>
  );
}

function CuentaCortada() {
  return (
    <div class="tira" role="status">
      <p>Tu cuenta se desconectó en este equipo. Tu avance sigue aquí, pero no se está sincronizando.</p>
      <a href="#/cuenta">Entrar de nuevo</a>
    </div>
  );
}

function VersionNueva() {
  const [usar, poner] = useState<(() => void) | null>(null);
  useEffect(() => alHaberVersion((f) => poner(() => f)), []);
  return usar ? (
    <div class="tira" role="status">
      <p>Hay una versión nueva de EduLoop.</p>
      <button class="enlace" onClick={usar}>
        Actualizar
      </button>
    </div>
  ) : null;
}

export function App() {
  const e = usarEstado();
  const { vista, id } = usarRuta();
  const [enRonda, ponerEnRonda] = useState(false);
  useEffect(() => vestir(e.ajustes), [e.ajustes]);
  useEffect(() => seguirSistema(() => vestir(ver().ajustes)), []);
  // Durante una práctica o un examen se quita la navegación para no perder el foco (ni la respuesta).
  const foco = (vista === 'practicar' || vista === 'examen' || vista === 'repaso') && e.sesion !== null && (vista === 'repaso' ? e.sesion.tipo === 'repaso' : e.sesion.id === id);
  useEffect(() => ponerEnRonda(foco), [foco]);
  const dias = racha(e, diaDe(Date.now()));
  const vidas = vidasAlDia(e.vidas, Date.now()).n;
  const activa = vista === 'm' || vista === 'leer' ? 'inicio' : vista === 'acerca' || vista === 'cuenta' || vista === 'iphone' ? 'ajustes' : vista;
  return (
    <>
      <a class="saltar" href="#contenido" onClick={(ev) => { ev.preventDefault(); document.getElementById('contenido')!.focus(); }}>
        Ir al contenido
      </a>
      {!foco && (
        <header class="cabeza">
          <a class="marca" href="#/" aria-label="EduLoop, ir a la pista">
            <Vuelta pct={72} ancho={38} />
            EduLoop
          </a>
          <nav aria-label="Principal" class="menu">
            {MENU.map((m) => (
              <a key={m.vista} href={m.href} aria-current={m.vista === activa ? 'page' : undefined}>
                <Icono n={m.icono} />
                <span>{m.texto}</span>
              </a>
            ))}
          </nav>
          <ul class="contadores">
            <li class="c-puntos">
              <strong>{e.puntos.toLocaleString('es-CO')}</strong> {e.puntos === 1 ? 'punto' : 'puntos'}
            </li>
            {dias > 0 && (
              <li>
                <Icono n="racha" t={18} />
                <strong>{dias}</strong>
                <span class="oculto">{dias === 1 ? 'día seguido' : 'días seguidos'}</span>
              </li>
            )}
            {e.ajustes.vidas && (
              <li class="vidas">
                <Icono n="vida" t={18} />
                <strong>{vidas}</strong>
                <span class="oculto">{plural(vidas, 'vida', 'vidas').replace(/^\d+ /, '')}</span>
              </li>
            )}
          </ul>
        </header>
      )}
      <Problema />
      {!enRonda && e.nube?.renovar === '' && vista !== 'cuenta' && <CuentaCortada />}
      {!enRonda && <VersionNueva />}
      <main id="contenido" tabIndex={-1} class={foco ? 'en-foco' : ''}>
        <Contenido vista={vista === 'inicio' && indice.length === 1 ? 'm' : vista} id={vista === 'inicio' && indice.length === 1 ? indice[0]!.id : id} />
      </main>
    </>
  );
}
