---
titulo: Kanban, XP y métricas de flujo
resumen: Limitar el trabajo en curso, medir el flujo y las prácticas técnicas que lo hacen posible.
fuentes: [kanban, xp, scrum]
---
## Los compromisos de Scrum

Cada artefacto de Scrum tiene un compromiso que dice hacia dónde apunta:

| Artefacto | Compromiso |
|---|---|
| Product Backlog | Objetivo del Producto |
| Sprint Backlog | Objetivo del Sprint |
| Incremento | Definición de Terminado |

La **Definición de Terminado** evita la discusión de siempre: «ya está, solo falta probarlo». Si algo no la cumple, no se entrega ni se muestra en la Sprint Review.

## Kanban

Kanban no pide Sprints ni cargos nuevos. Pide ver el trabajo y controlar cuánto hay empezado a la vez.

::: diagrama kanban
Cada columna tiene un límite. Con «En revisión» llena, lo útil es ayudar a revisar, no empezar otra tarea.
:::

El límite de **trabajo en curso** (WIP, por sus siglas en inglés) obliga a **terminar antes de empezar**. Al principio incomoda. Después las tareas salen más rápido, porque nadie salta entre cinco cosas a la vez.

La guía de Kanban pide medir cuatro cosas:

- **Trabajo en curso:** cuántas tareas están empezadas y sin terminar.
- **Rendimiento:** cuántas se terminan por unidad de tiempo.
- **Tiempo de ciclo:** cuánto tardó una tarea desde que empezó hasta que terminó.
- **Edad:** cuánto lleva abierta una tarea que todavía no termina.

### La ley de Little

En un flujo estable se cumple que:

`tiempo de ciclo promedio = trabajo en curso promedio / rendimiento promedio`

Un equipo con 12 tareas abiertas que termina 3 por semana tarda en promedio 4 semanas en cada una. Si baja a 6 abiertas y mantiene el ritmo, tarda 2.

## Programación extrema (XP)

Scrum y Kanban no dicen cómo programar. XP sí: desarrollo guiado por pruebas, **programación en parejas**, integración continua, diseño simple y refactorización constante. Sin prácticas así, entregar cada semana acumula problemas en el código.

=== práctica ===
?1 calcular: Un equipo tiene en promedio 15 tareas abiertas y termina 5 por semana. Con la ley de Little, ¿cuántas semanas tarda una tarea?
= 3 semanas
~ Divide el trabajo en curso entre el rendimiento.
! 15 / 5 = 3 semanas. Para bajar ese tiempo, lo más directo es tener menos tareas abiertas.

?2 conectar: Une cada artefacto de Scrum con su compromiso.
- Product Backlog => Objetivo del Producto
- Sprint Backlog => Objetivo del Sprint
- Incremento => Definición de Terminado
! El compromiso da un punto de comparación para saber si se avanza en la dirección correcta.

?3 opcion: La columna «En revisión» llegó a su límite y acabas de terminar de programar. ¿Qué propone Kanban?
- Empezar otra tarea para no quedar sin hacer nada
- Subir el límite de la columna
* Ayudar a revisar lo que está esperando
- Mover tu tarea a «Hecho» y revisarla luego
! El límite señala dónde está el cuello de botella. Ayudar ahí acelera todo el flujo; empezar otra tarea lo empeora.

?4 completar: La sigla en inglés para el trabajo en curso es ___.
= WIP | work in progress
~ Son tres letras: *work in…*
! Limitar el WIP es la forma más simple de reducir el tiempo de ciclo.

?5 conectar: Une cada métrica de flujo con lo que mide.
- Trabajo en curso => Tareas empezadas y sin terminar
- Rendimiento => Tareas terminadas por semana
- Tiempo de ciclo => Lo que tardó una tarea ya terminada
- Edad => Lo que lleva abierta una tarea sin terminar
! La edad es la que avisa a tiempo: muestra qué tarea se está quedando antes de que sea tarde.

?6 clasificar: ¿De dónde viene cada práctica?
# Scrum: Trabajar en Sprints | Hacer una Retrospective
# Kanban: Limitar el trabajo en curso | Medir la edad de las tareas
# XP: Programar en parejas | Escribir primero la prueba
! Se pueden combinar. Muchos equipos usan Sprints, límites de trabajo en curso y prácticas de XP a la vez.

?7 opcion: Una tarea está programada, pero le faltan las pruebas que exige la Definición de Terminado. ¿Qué se hace en la Sprint Review?
- Se presenta aclarando que está casi lista
* No se presenta y vuelve al Product Backlog
- Se entrega y se prueba en el siguiente Sprint
- El Product Owner decide si cuenta como terminada
! La guía es clara: lo que no cumple la definición no se entrega ni se muestra. Así «terminado» significa lo mismo para todos.

?8 calcular: Con el mismo ritmo de 5 tareas por semana, ¿cuántas tareas abiertas debería tener el equipo para tardar 1 semana en cada una?
= 5 tareas
~ Despeja el trabajo en curso: tiempo de ciclo por rendimiento.
! 1 semana por 5 tareas por semana = 5 tareas. Pasar de 15 a 5 abiertas reduce la espera a la tercera parte.
