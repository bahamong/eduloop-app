---
titulo: Espiral, Proceso Unificado y cómo elegir
resumen: Modelos guiados por el riesgo, y cuatro preguntas para decidir.
fuentes: [boehm, pressman, swebok]
---
## Espiral

Barry Boehm lo propuso para proyectos grandes con mucha incertidumbre. El software crece en vueltas, y antes de cada una se responde una pregunta: **¿cuál es el mayor riesgo ahora mismo?**

::: diagrama espiral
Cada vuelta pasa por los mismos cuatro cuadrantes, y el producto crece hacia afuera.
:::

Cada vuelta tiene cuatro momentos:

1. Definir objetivos y alternativas.
2. Evaluar riesgos y reducirlos, por ejemplo con un prototipo.
3. Desarrollar y comprobar.
4. Planear la vuelta siguiente.

La espiral exige saber evaluar riesgos. Si el equipo no detecta uno importante, el modelo no lo protege.

## Proceso Unificado

Organiza el proyecto en cuatro fases, y cada una puede tener varias iteraciones:

| Fase | Pregunta que responde |
|---|---|
| Inicio | ¿Vale la pena y es viable? |
| Elaboración | ¿Qué arquitectura resuelve lo más difícil? |
| Construcción | ¿Cómo completamos el producto? |
| Transición | ¿Está listo para las personas que lo usarán? |

Se guía por casos de uso, pone la arquitectura en el centro y avanza por iteraciones.

## Cuatro preguntas para elegir

- **¿Qué tan claros son los requisitos?** Si son claros y estables, sirve un modelo secuencial. Si no, uno que repita.
- **¿Qué pasa si falla?** Un riesgo alto pide más análisis, más pruebas y más registro.
- **¿Se puede entregar por partes?** Un puente no; una aplicación casi siempre sí.
- **¿El cliente puede participar seguido?** Sin su respuesta, iterar no enseña nada.

En la práctica los equipos **combinan**: requisitos generales al inicio, iteraciones cortas para construir y controles estrictos solo donde el riesgo lo pide.

=== práctica ===
?1 opcion: ¿Qué distingue al modelo en espiral de los demás?
- Que solo permite una vuelta
* Que el análisis de riesgos dirige cada vuelta
- Que reemplaza la documentación por reuniones con el cliente
- Que lo dirige el cliente
! En la espiral, lo que se hace en cada vuelta depende del mayor riesgo que quede por resolver.

?2 ordenar: Ordena las fases del Proceso Unificado.
1. Inicio
2. Elaboración
3. Construcción
4. Transición
! Primero se decide si vale la pena, luego se asegura la arquitectura, se completa el producto y se entrega.

?3 completar: La espiral fue propuesta por Barry ___.
= Boehm
~ Su apellido empieza por B y tiene cinco letras.
! La publicó en 1988 en la revista IEEE Computer, con el nombre *A Spiral Model of Software Development and Enhancement*.

?4 conectar: Une cada fase del Proceso Unificado con su pregunta.
- Inicio => ¿Vale la pena y es viable?
- Elaboración => ¿Qué arquitectura resuelve lo más difícil?
- Construcción => ¿Cómo completamos el producto?
- Transición => ¿Está listo para quienes lo usarán?
! La elaboración es la fase que más riesgo quita: ahí se prueba que la arquitectura aguanta.

?5 ordenar: Ordena los momentos de una vuelta de la espiral.
1. Definir objetivos y alternativas
2. Evaluar y reducir riesgos
3. Desarrollar y comprobar
4. Planear la vuelta siguiente
! El riesgo se ataca antes de desarrollar, que es cuando corregir todavía es barato.

?6 clasificar: ¿Qué enfoque conviene más en cada proyecto?
# Secuencial: Cambiar una tarifa fijada por ley | Migrar datos con un formato ya definido
# Por iteraciones: Una red social para un público nuevo | Un asistente que nadie ha construido antes
! La clave es la claridad: lo que ya se conoce se puede planear de una vez; lo desconocido se explora por vueltas.

?7 opcion: Un equipo usa la espiral, pero nadie sabe identificar riesgos. ¿Qué pasará?
- Nada: el modelo los encuentra solo
- El proyecto se convierte en cascada
* Avanzará en vueltas, pero sin la protección que la espiral ofrece
- El cliente deberá asumir el análisis
! La espiral depende de la habilidad para evaluar riesgos. Sin eso, solo es dar vueltas.

?8 opcion: Vas a crear el software de un equipo médico y los requisitos todavía son inciertos. ¿Qué combinación es más razonable?
- Entregar rápido y corregir con los pacientes
- Una cascada estricta, sin prototipos
* Prototipos para aclarar los requisitos y controles estrictos antes de cada entrega
- Iterar sin dejar documentos ni registro de las pruebas, para ganar tiempo y llegar antes a los hospitales
! Se puede iterar para aprender y, al mismo tiempo, exigir pruebas y registro porque el riesgo es alto. Un enfoque no excluye al otro.
