---
titulo: Partes que encajan
resumen: Modularidad, cohesión, acoplamiento y los diagramas que ayudan a conversar sobre el diseño.
fuentes: [acoplamiento, uml, swebok]
---
Los requisitos dicen **qué** debe hacer el software. El diseño decide **cómo** se organiza para hacerlo. Diseñar es partir un problema grande en piezas que una persona pueda entender de una en una.

## Dos ideas que lo explican casi todo

**Cohesión:** qué tan relacionado está lo que hay **dentro** de una pieza. Una clase `Factura` que calcula totales e impuestos es cohesiva. Una clase `Utilidades` que envía correos, convierte fechas y calcula impuestos no lo es.

**Acoplamiento:** cuánto depende una pieza **de las otras**. Si cambiar la base de datos obliga a tocar las pantallas, hay demasiado acoplamiento.

La meta es siempre la misma: **cohesión alta y acoplamiento bajo**. Así un cambio se queda en un solo lugar.

## Ocultar lo que puede cambiar

Una buena pieza muestra **qué hace** y esconde **cómo lo hace**. Quien llama a `guardar(cita)` no necesita saber si se guarda en un archivo o en una base de datos. A eso se le llama **encapsulamiento**.

## Arquitectura en capas

Una forma muy común de organizar una aplicación:

::: diagrama capas
Cada capa habla solo con la de abajo. La lógica del negocio no sabe cómo se dibuja la pantalla.
:::

## Diagramas para conversar

UML es un lenguaje de dibujos con reglas comunes. Los más usados:

| Diagrama | Responde |
|---|---|
| Casos de uso | ¿Quién usa el sistema y para qué? |
| Clases | ¿Qué cosas hay y cómo se relacionan? |
| Secuencia | ¿Quién le habla a quién, y en qué orden? |
| Estados | ¿Por qué estados pasa un objeto? |
| Actividades | ¿Qué pasos y decisiones tiene un proceso? |

No hace falta dibujarlo todo. Un diagrama vale la pena si evita un malentendido.

=== práctica ===
?1 opcion: ¿Qué combinación busca un buen diseño?
- Cohesión baja y acoplamiento bajo
- Cohesión baja y acoplamiento alto
* Cohesión alta y acoplamiento bajo
- Cohesión alta y acoplamiento alto
! Cada pieza hace una cosa bien definida y depende poco de las demás.

?2 completar: Cuánto depende una pieza de las otras se llama ___.
= Acoplamiento
~ Piensa en vagones de tren enganchados unos a otros.
! Con mucho acoplamiento, un cambio pequeño se propaga por todo el sistema.

?3 conectar: Une cada diagrama UML con la pregunta que responde.
- Casos de uso => ¿Quién usa el sistema y para qué?
- Clases => ¿Qué cosas hay y cómo se relacionan?
- Secuencia => ¿Quién le habla a quién, y en qué orden?
- Estados => ¿Por qué situaciones pasa un pedido?
! Elegir el diagrama es elegir la pregunta que quieres aclarar.

?4 clasificar: ¿Señal de buen diseño o de problema?
# Buen diseño: Cambiar de base de datos sin tocar las pantallas | Una clase con un propósito claro
# Problema: Una clase Utilidades que hace de todo | Un cambio de texto obliga a editar quince archivos
! Los dos problemas tienen nombre: poca cohesión en el primero y mucho acoplamiento en el segundo.

?5 opcion: ¿Qué gana quien usa `guardar(cita)` sin saber dónde se guarda?
- Que el programa ocupa menos memoria, porque no carga ese código
* Que se puede cambiar la forma de guardar sin cambiar su código
- Que ya no hace falta probar
- Que el dato queda cifrado
! Esconder el cómo permite cambiarlo. Eso es encapsular.

?6 ordenar: Ordena las capas desde la persona hasta los datos.
1. Presentación
2. Lógica del negocio
3. Acceso a datos
4. Base de datos
! Cada capa usa la de abajo y no conoce a la de arriba.

?7 opcion: Quieres explicar a tu equipo en qué orden se comunican la app, el banco y el correo al pagar. ¿Qué diagrama usas?
- Casos de uso
- Clases
* Secuencia
- Estados
! El de secuencia muestra los mensajes de arriba hacia abajo, en el tiempo.

?8 completar: Qué tan relacionado está lo que hay dentro de una misma pieza se llama ___.
= Cohesión
~ Es la palabra para un grupo muy unido.
! Una prueba rápida: si describir lo que hace una clase te obliga a usar "y" tres veces, le falta cohesión.
