import { Titulo } from '../componentes/basicos.tsx';

export const NoEsta = () => (
  <div class="hoja">
    <Titulo pestana="No existe">Esta página no existe</Titulo>
    <p class="entrada">El enlace está mal escrito o la lección cambió de lugar.</p>
    <a class="boton" href="#/">
      Volver a la pista
    </a>
  </div>
);
