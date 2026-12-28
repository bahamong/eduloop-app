---
titulo: Publicar por partes y medir
resumen: Estrategias de despliegue, observabilidad, métricas de DORA y presupuesto de error.
fuentes: [dora, sre, humble]
---
## Estrategias para arriesgar menos

| Estrategia | Cómo funciona | Volver atrás |
|---|---|---|
| Azul y verde | Dos ambientes iguales; se cambia el tráfico de uno al otro | Inmediato |
| Canario | Primero un grupo pequeño; si todo va bien, el resto | Rápido, con pocos afectados |
| Gradual (*rolling*) | Se reemplazan los servidores de a pocos | Más lento |

Una **bandera de función** (*feature flag*) separa publicar de activar: el código llega apagado y se enciende cuando se decide.

## Observar

Tres clases de señales ayudan a entender qué pasa por dentro:

- **Métricas:** números en el tiempo, como peticiones por segundo.
- **Registros** (*logs*): qué ocurrió y cuándo.
- **Trazas:** el recorrido de una petición por varios servicios.

Una buena alerta avisa de algo que **afecta a las personas** y que alguien puede arreglar. Si suena por todo, se termina ignorando.

## Las métricas de DORA

El programa de investigación DORA mide la entrega de software con dos miradas:

- **Rapidez:** tiempo desde el commit hasta producción, frecuencia de despliegue y tiempo de recuperación de un despliegue fallido.
- **Estabilidad:** porcentaje de cambios que fallan y porcentaje de despliegues hechos para arreglar algo urgente.

Su hallazgo más citado es que rapidez y estabilidad **no se oponen**: los mejores equipos suelen tener las dos.

## Cuánto fallo es aceptable

Un **SLO** es un objetivo de servicio, por ejemplo «disponible el 99,9 % del mes». Lo que falta para el 100 % es el **presupuesto de error**. En un mes de 30 días hay 43.200 minutos, así que el 0,1 % son 43,2 minutos.

Mientras quede presupuesto, el equipo publica cosas nuevas. Si se agota, se dedica a la estabilidad. Así la discusión se decide con un número.

=== práctica ===
?1 conectar: Une cada estrategia con su idea.
- Azul y verde => Cambiar el tráfico entre dos ambientes iguales
- Canario => Empezar por un grupo pequeño
- Gradual => Reemplazar los servidores de a pocos
- Bandera de función => Publicar apagado y encender después
! Se pueden combinar: una bandera de función encendida solo para el 5 % de las personas es un canario.

?2 calcular: Un equipo hizo 40 despliegues este mes y 6 causaron un problema en producción. ¿Qué porcentaje de cambios falló?
= 15 %
~ Fallidos entre totales, por cien.
! 6 / 40 = 0,15. Es una de las métricas de estabilidad de DORA.

?3 calcular: Un servicio promete estar disponible el 99,5 % de un mes de 30 días (43.200 minutos). ¿Cuántos minutos de fallo caben en el presupuesto?
= 216 minutos
~ Calcula el 0,5 % de 43.200.
! 43.200 × 0,005 = 216 minutos, unas tres horas y media.

?4 clasificar: ¿Qué clase de señal es?
# Métrica: 320 peticiones por segundo | Memoria al 71 %
# Registro: 10:42 el pago 881 fue rechazado | 10:43 se reinició el servicio
# Traza: Recorrido de una compra por tres servicios
! Las métricas avisan que algo pasa, los registros dicen qué fue y las trazas muestran dónde.

?5 opcion: ¿Qué ventaja da una bandera de función?
- Hace que el código corra más rápido
- Evita tener que escribir pruebas
* Permite publicar el código sin activarlo todavía
- Reemplaza al control de versiones cuando hay varios equipos
! También hay que quitarlas cuando ya no se usan. Una bandera olvidada es deuda técnica.

?6 completar: Lo que falta para llegar al 100 % de un objetivo de servicio se llama presupuesto de ___.
= Error | errores
~ Es la cantidad de fallos que el equipo se permite.
! Si queda presupuesto se arriesga; si se agotó, primero se estabiliza.

?7 opcion: Según las investigaciones de DORA, ¿qué relación hay entre rapidez y estabilidad?
- Quien publica más seguido siempre falla más
* No se oponen: los mejores equipos suelen tener las dos
- Solo una empresa grande puede tener ambas
- La estabilidad depende sobre todo del lenguaje de programación
! Publicar cambios pequeños con pruebas automáticas mejora las dos cosas a la vez.

?8 opcion: El equipo recibe 200 alertas al día y ya nadie las mira. ¿Qué conviene hacer?
- Agregar una alerta que avise si nadie las lee
- Enviarlas a más personas
* Dejar solo las que afectan a las personas y se pueden atender
- Apagar todo el monitoreo
! Una alerta que no pide una acción es ruido, y el ruido tapa la que sí importa. En Knight Capital hubo 97 avisos sin atender.
