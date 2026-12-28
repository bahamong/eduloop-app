---
titulo: Estimar, planear y prever
resumen: Tres valores, puntos y velocidad, ruta crítica y exposición al riesgo.
fuentes: [pmbok, cohn, gao]
---
## Estimar con tres valores

Una estimación de un solo número esconde la duda. **PERT** usa tres: optimista (O), más probable (M) y pesimista (P).

`estimación = (O + 4M + P) / 6`

Si una tarea puede tomar 2, 4 o 12 días: (2 + 16 + 12) / 6 = **5 días**. El caso pesimista empuja el resultado por encima de lo «más probable».

## Puntos y velocidad

Muchos equipos comparan tareas entre sí en lugar de contar horas. Una de 5 puntos cuesta más que una de 2. La **velocidad** es cuántos puntos termina el equipo en cada iteración.

Con 60 puntos pendientes y una velocidad de 20, faltan unas 3 iteraciones. La velocidad sirve para que el equipo se planee; **no sirve para comparar equipos**, porque cada uno mide a su manera.

## La ruta crítica

Es la cadena de tareas dependientes **más larga**. Marca la duración mínima del proyecto: si una de sus tareas se atrasa un día, todo se atrasa un día.

::: diagrama ruta
A, B y D suman 9 días; A, C y D suman 6. La ruta crítica es la primera, y C puede atrasarse hasta 3 días.
:::

El margen de las demás tareas se llama **holgura**.

## Riesgos

Un riesgo es algo que **podría** pasar. Se compara con la **exposición**:

`exposición = probabilidad × impacto`

Un 30 % de probabilidad de perder 10 millones da una exposición de 3 millones. Con cada riesgo hay cuatro salidas: **evitarlo, reducirlo, transferirlo** (un seguro, por ejemplo) o **aceptarlo** a propósito.

::: caso HealthCare.gov, 2013
El 1 de octubre de 2013 abrió el sitio para contratar seguros de salud en Estados Unidos, y muchas personas no pudieron usarlo. La oficina de auditoría del Congreso (GAO) señaló una **planeación y una supervisión deficientes**.

El costo comprometido en el sistema principal pasó de unos 56 millones de dólares a más de 209 millones entre septiembre de 2011 y febrero de 2014. La fecha era fija y los requisitos seguían cambiando: el triángulo se rompió por el costo y por la calidad.
:::

=== práctica ===
?1 calcular: Una tarea puede tomar 1 día (optimista), 3 días (más probable) o 11 días (pesimista). ¿Cuál es la estimación PERT?
= 4 días
~ (O + 4M + P) / 6
! (1 + 12 + 11) / 6 = 24 / 6 = 4 días, uno más que el valor «más probable».

?2 calcular: Quedan 84 puntos y el equipo termina 28 por iteración. ¿Cuántas iteraciones faltan?
= 3 iteraciones
~ Puntos pendientes entre velocidad.
! 84 / 28 = 3. Conviene dar un rango, por ejemplo de 3 a 4, porque la velocidad cambia.

?3 calcular: Hay un 20 % de probabilidad de que un proveedor falle, y costaría 15 millones. ¿Cuál es la exposición, en millones?
= 3 millones
~ Probabilidad por impacto. El 20 % es 0,2.
! 0,2 × 15 = 3 millones. Sirve para comparar riesgos y para saber cuánto vale la pena gastar en reducirlo.

?4 completar: La cadena de tareas que marca la duración mínima del proyecto se llama ruta ___.
= Crítica
~ Si se atrasa, todo se atrasa.
! Es la cadena más larga, aunque suene raro que la más larga marque el mínimo.

?5 conectar: Una tienda teme que se caiga su servidor en diciembre. Une cada salida con su ejemplo.
- Evitar => No lanzar nada nuevo en diciembre
- Reducir => Agregar un segundo servidor
- Transferir => Contratar un seguro
- Aceptar => Anotarlo y no hacer nada más
! Aceptar también es válido si se decide a propósito y queda escrito.

?6 opcion: El equipo A tiene velocidad 40 y el equipo B, 25. ¿Qué se puede concluir?
- Que A es mejor
- Que B necesita más horas o más gente para alcanzar a A
* Nada: cada equipo mide sus puntos a su manera
- Que conviene pasar gente de B a A
! Los puntos comparan tareas dentro de un mismo equipo. Usarlos para competir solo logra que se inflen.

?7 calcular: A dura 3 días. Después van B, de 5, y C, de 2, al mismo tiempo. Cuando terminan las dos empieza D, de 4. ¿Cuántos días dura el proyecto como mínimo?
= 12 días
~ Suma la cadena más larga.
! A + B + D = 3 + 5 + 4 = 12 días. C puede atrasarse hasta 3 días sin mover el final.

?8 clasificar: ¿Señal de buena o de mala gestión?
# Buena: Anotar los riesgos y revisarlos | Avisar cuando cambia el costo
# Mala: Requisitos que cambian con la fecha fija | Nadie supervisa el gasto
! Una fecha inamovible exige poder recortar alcance. Si nada puede ceder, cede la calidad.
