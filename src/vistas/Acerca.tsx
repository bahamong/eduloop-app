import { indice } from '../estado/curso.ts';
import { modo, plataforma } from '../plataforma/modo.ts';
import { Titulo } from '../componentes/basicos.tsx';

export const Acerca = () => (
  <div class="hoja lectura">
    <Titulo pestana="Acerca de">Acerca de EduLoop</Titulo>
    <p class="entrada">EduLoop enseña el ciclo de vida del software con lecturas cortas, ejercicios y repasos. Es gratis y de código abierto.</p>
    <h2>Tus datos</h2>
    {modo === 'aula' ? (
      <p>Tu avance y tu nota se guardan en el aula virtual de tu institución. EduLoop no los envía a ningún otro lugar.</p>
    ) : (
      <p>No hay cuentas ni servidor propio. Tu nombre, tu foto y tu avance se guardan en este equipo y no se envían a nadie. Si borras los datos del navegador también se borran, así que conviene guardar un archivo de vez en cuando desde Ajustes.</p>
    )}
    <p>{modo === 'aula' ? 'Hay un caso en el que otra empresa recibe algo:' : 'Hay dos casos en los que otra empresa recibe algo:'}</p>
    <ul>
      {modo === 'web' && <li>La página se descarga desde GitHub Pages. Como cualquier sitio web, GitHub ve la dirección IP de quien la abre.</li>}
      {plataforma === 'ios' && <li>Si tu iPhone hace copias de seguridad en iCloud, el avance va incluido en ellas.</li>}
      {plataforma === 'android' && <li>Si guardas tu avance en un archivo y lo compartes, lo recibe la aplicación que elijas.</li>}
      <li>Al escuchar una lección se usa la voz de tu equipo. Si solo hay voces en Internet, el texto de la lección pasa por ese servicio{modo === 'nativo' ? '.' : ' y la aplicación te avisa.'}</li>
    </ul>
    <h2>De dónde sale el contenido</h2>
    <p>Los textos y los ejercicios se escribieron para este curso. Cada lección cita al final los libros, normas e informes en los que se apoya. Los casos reales tienen su informe oficial o su estudio publicado.</p>
    <p>Las cifras de los ejercicios son ejemplos para practicar. No describen empresas ni proyectos reales.</p>
    <p>
      Los {indice.reduce((s, m) => s + m.lecciones.reduce((t, l) => t + l.preguntas.length, 0), 0)} ejercicios y los minutos de cada lección se cuentan solos. Los minutos son un cálculo: 180 palabras por minuto y medio minuto por ejercicio.
    </p>
    <h2>Límites</h2>
    <p>Los exámenes son para que te evalúes tú. No reemplazan una certificación ni una nota oficial.</p>
    {modo !== 'aula' && (
      <>
        <h2>Para docentes</h2>
        <p>
          Hay un <a href="https://bahamong.github.io/eduloop-app/eduloop-scorm-1.2.zip">paquete SCORM 1.2</a> para subir a Moodle u otra aula virtual. Cada módulo guarda el avance de cada estudiante y entrega la nota del examen.
        </p>
      </>
    )}
    <h2>Quién lo hizo</h2>
    <p>Nació como un proyecto académico en equipo en la Universidad de los Llanos, en Colombia, y después se rehízo desde cero.</p>
    <p>
      El código y el contenido están en{' '}
      <a href="https://github.com/bahamong/eduloop-app" target="_blank" rel="noreferrer">
        GitHub
      </a>
      . Si encuentras un error,{' '}
      <a href="https://github.com/bahamong/eduloop-app/issues" target="_blank" rel="noreferrer">
        cuéntalo aquí
      </a>
      .
    </p>
    <p class="nota">Letra Archivo, de Omnibus-Type, y OpenDyslexic, de Abbie Gonzalez, ambas con licencia SIL OFL. Versión {__APP_VERSION__}.</p>
  </div>
);
