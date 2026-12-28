# EduLoop

Aprende el ciclo de vida del software en español, con lecciones cortas, ejercicios y repasos. Es gratis, no pide cuenta y funciona sin conexión.

**[Abrir EduLoop](https://bahamong.github.io/eduloop-app/)**

![La pista de EduLoop: diez módulos alrededor de un velódromo](capturas/pista.png)

| La pista de noche | Una lección | Un ejercicio | El progreso |
|---|---|---|---|
| ![Pista en celular con tema oscuro](capturas/celular-pista.png) | ![Lección sobre diseño](capturas/celular-leccion.png) | ![Pregunta de opción múltiple](capturas/celular-ejercicio.png) | ![Puntos, aciertos y racha](capturas/celular-progreso.png) |

El avance que se ve en las capturas es un ejemplo.

## Qué hace

- **Diez módulos y veinte lecciones**: proceso, modelos, agilidad, requisitos, diseño, construcción, pruebas, despliegue, mantenimiento y gestión. Cada módulo tiene nivel básico, nivel avanzado y examen.
- **161 ejercicios de seis tipos**: elegir, ordenar, conectar, completar, clasificar y calcular. Se hacen con el dedo, el ratón o el teclado.
- **Repaso espaciado**: lo que fallas vuelve al día siguiente, y luego a los 3, 7 y 16 días.
- **Puntos, vidas y racha**, sin inventar rivales. Las vidas se pueden apagar.
- **Glosario** de 88 términos, con enlace a la lección donde se explican.
- **Para leer mejor**: tema claro y oscuro, alto contraste, tamaño de texto, letra para dislexia y lectura en voz alta.
- **Sin conexión** después de la primera visita. Si cierras a mitad de una práctica o un examen, retomas donde ibas.

## Cómo tenerla

| Dónde | Cómo |
|---|---|
| Navegador | Abre [bahamong.github.io/eduloop-app](https://bahamong.github.io/eduloop-app/). |
| iPhone y iPad | Ábrela en Safari, toca **Compartir** y luego **Agregar a inicio**. |
| Android | En Chrome, menú y **Instalar aplicación**. Los archivos APK se publican en [Releases](https://github.com/bahamong/eduloop-app/releases). |
| Moodle u otra aula virtual | Sube el [paquete SCORM 1.2](https://bahamong.github.io/eduloop-app/eduloop-scorm-1.2.zip). Guarda el avance de cada estudiante y entrega la nota del examen. |

## Tus datos

No hay cuentas ni servidor propio. El avance, el nombre y la foto se quedan en tu equipo, y el navegador bloquea cualquier envío a otro sitio. Para pasar el avance a otro equipo, guárdalo en un archivo desde **Ajustes** y ábrelo allá.

Otra empresa recibe algo en dos casos: GitHub ve la dirección IP de quien abre la página, como cualquier sitio web, y si el navegador solo tiene voces en Internet, el texto de la lección que decides escuchar pasa por ese servicio. La aplicación lo avisa en ese momento.

## De dónde sale el contenido

Los textos y los ejercicios se escribieron para este curso. Cada lección cita al final sus fuentes: SWEBOK, normas ISO/IEC, la Guía de Scrum, el Manifiesto Ágil, ISTQB, DORA y los informes oficiales de los casos reales, entre otras. La lista completa está en [`contenido/fuentes.yml`](contenido/fuentes.yml).

Las cifras de los ejercicios son ejemplos para practicar. Los minutos de cada lección son un cálculo: 180 palabras por minuto y medio minuto por ejercicio.

## Cómo se ejecuta

Hace falta [Node.js](https://nodejs.org) 24 o más nuevo.

```bash
npm install
npm run dev
```

| Orden | Qué hace |
|---|---|
| `npm run build` | Arma el sitio en `dist/` |
| `npm run preview` | Muestra el sitio armado en `http://localhost:4173` |
| `npm run contenido` | Revisa lecciones, ejercicios y fuentes |
| `npm test` | Pruebas de las reglas: corrección, vidas, repaso, exámenes y datos guardados |
| `npm run test:navegador` | Pruebas de uso en un navegador, con el sitio ya armado |
| `npm run peso` | Falla si el sitio pesa más de lo permitido |
| `npm run scorm` | Crea el paquete para aulas virtuales |
| `npm run apps` | Copia el sitio a los proyectos de `android/` e `ios/` |

Para cambiar o agregar lecciones no hace falta programar: están en texto dentro de [`contenido/`](contenido), y [`contenido/LEEME.md`](contenido/LEEME.md) explica el formato.

Cada cambio en `main` pasa por todas las pruebas en GitHub. Si algo falla, no se publica.

## Origen

EduLoop nació como un proyecto académico en equipo en la Universidad de los Llanos, en Colombia. Esta versión se rehízo desde cero.

Código y contenido con licencia [MIT](LICENSE). Las letras Archivo y OpenDyslexic tienen licencia SIL OFL.
