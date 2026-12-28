---
titulo: Qué es el ciclo de vida
resumen: Las cinco actividades que hay detrás de cualquier programa, grande o pequeño.
fuentes: [pressman, swebok, iso12207]
---
Un programa no aparece cuando alguien termina de escribir código. Antes hubo que entender un problema, y después habrá que corregirlo, adaptarlo y, algún día, apagarlo. Todo ese recorrido es el **ciclo de vida del software**. En inglés lo verás como SDLC (*software development life cycle*).

## Para qué sirve tener un proceso

Construir sin proceso funciona en un proyecto de una tarde. Cuando hay más personas, más meses o más dinero, un proceso responde preguntas que de otro modo se contestan tarde:

- ¿Entendimos lo mismo que el cliente?
- ¿Qué se hace primero y quién lo hace?
- ¿Cómo sabemos que ya funciona?

Un proceso **no es una receta rígida**. El equipo lo adapta: una tienda en línea y el software de un marcapasos no necesitan los mismos controles.

## Las cinco actividades

Pressman y Maxim describen cinco actividades que aparecen en casi todos los proyectos:

1. **Comunicación.** Hablar con quienes usarán el software y entender qué necesitan.
2. **Planeación.** Decidir tareas, riesgos, recursos y fechas.
3. **Modelado.** Hacer bocetos del problema y de la solución antes de construirla.
4. **Construcción.** Escribir el código y probarlo.
5. **Despliegue.** Entregar, y escuchar lo que dicen quienes lo usan.

::: diagrama ciclo
Las cinco actividades forman una vuelta: lo que se aprende al desplegar alimenta la siguiente comunicación.
:::

## Por qué es un ciclo

Lo importante es la flecha que vuelve al inicio. Las personas piden cambios cuando ven el software funcionando, no cuando leen un documento. Por eso casi todos los equipos repiten las cinco actividades muchas veces, y cada vuelta deja un **incremento**: una versión que ya hace algo más que la anterior.

> Otros autores hablan de seis o siete fases (planificación, análisis, diseño, implementación, pruebas, despliegue, mantenimiento). El trabajo es el mismo: cambia dónde ponen los cortes.

=== práctica ===
?1 opcion: ¿Qué es el ciclo de vida del software?
- El tiempo que tarda un equipo en escribir el código
* Todo el recorrido de un programa, desde entender el problema hasta retirarlo
- La garantía que ofrece el fabricante después de vender el programa
- La lista de versiones publicadas en una tienda
! Escribir código es solo una parte. El ciclo empieza al entender el problema y termina cuando el software se retira.

?2 ordenar: Ordena las cinco actividades del proceso en una primera vuelta.
1. Comunicación
2. Planeación
3. Modelado
4. Construcción
5. Despliegue
! Primero se entiende, luego se planea, se modela, se construye y se entrega. Después la vuelta empieza otra vez.

?3 conectar: Une cada actividad con lo que se hace en ella.
- Comunicación => Entender qué necesita quien lo va a usar
- Planeación => Definir tareas, riesgos y fechas
- Modelado => Hacer bocetos de la solución
- Construcción => Escribir código y probarlo
! Fíjate en que las pruebas van junto al código, dentro de la construcción, y no al final de todo.

?4 completar: La actividad en la que se entrega el software y se escucha a quienes lo usan se llama ___.
= Despliegue | implementación | entrega
~ Es la quinta actividad. También se usa para hablar de poner una versión en producción.
! El despliegue cierra una vuelta y abre la siguiente: los comentarios que llegan ahí son la nueva comunicación.

?5 opcion: Un equipo muestra una primera versión y el cliente pide cambios. ¿Qué indica eso?
- Que la primera comunicación falló y conviene detener el proyecto para empezar de cero
- Que el proceso era demasiado rígido para el cliente
* Que el ciclo está funcionando: ver el software ayuda a saber qué se necesita
- Que faltó un contrato más detallado
! Pedir cambios al ver algo funcionando es lo normal. Por eso conviene mostrar avances pronto y no al final.

?6 clasificar: ¿A qué actividad pertenece cada tarea?
# Comunicación: Entrevistar a una enfermera | Observar cómo se atiende hoy un turno
# Modelado: Dibujar las pantallas | Decidir cómo se conectan los módulos
# Construcción: Programar el registro | Corregir un error que encontró una prueba
! Una pista: si escuchas, es comunicación; si dibujas o decides la forma, es modelado; si el resultado se ejecuta, es construcción.

?7 completar: Cada vuelta deja una versión que hace algo más que la anterior. A esa versión se le llama ___.
= Incremento
~ Viene del verbo incrementar.
! Un incremento es software que funciona, no un documento ni un porcentaje de avance.

?8 opcion: ¿Cuál de estas ideas sobre el proceso es correcta?
* El equipo lo adapta al tamaño y al riesgo del proyecto
- Debe aplicarse igual en todos los proyectos para que sirva
- Solo hace falta en empresas grandes
- Reemplaza la necesidad de hablar con el cliente
! Un marcapasos exige controles que una página personal no necesita. El proceso se ajusta al riesgo.
