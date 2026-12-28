---
titulo: Historias, criterios y prioridades
resumen: Escribir historias de usuario útiles, acordar cuándo están listas y decidir qué va primero.
fuentes: [invest, gherkin, swebok, lascad]
---
## Historias de usuario

Una historia es una **invitación a conversar**, no un contrato. El formato más común:

> Como **paciente**, quiero **recibir un aviso el día anterior** para **no olvidar mi cita**.

El "para" es lo más valioso: explica el motivo y permite encontrar una solución mejor.

Bill Wake propuso la palabra **INVEST** para revisar si una historia está bien:

| Letra | La historia es… |
|---|---|
| I | Independiente de las demás |
| N | Negociable: los detalles se conversan |
| V | Valiosa para alguien |
| E | Estimable por el equipo |
| S | Pequeña (*small*): cabe en una iteración |
| T | Comprobable (*testable*) |

## Criterios de aceptación

Dicen cuándo la historia está completa. Una forma clara es **Dado, Cuando, Entonces**, de Gherkin:

```
Dado que tengo una cita mañana a las 8:00
Cuando son las 18:00 de hoy
Entonces recibo un aviso con la hora y el lugar
```

Escritos así, se pueden convertir en pruebas automáticas.

## Decidir qué va primero

Con **MoSCoW** cada requisito cae en un grupo:

- **Must:** sin esto no se puede entregar.
- **Should:** importante, pero hay una alternativa temporal.
- **Could:** deseable, si alcanza el tiempo.
- **Won't:** esta vez no. Escribirlo evita que vuelva a discutirse cada semana.

Si todo es *Must*, no hay prioridades.

## Trazabilidad

Poder seguir un requisito hasta su diseño, su código y sus pruebas. Sirve para responder dos preguntas: "si cambia esto, ¿qué más se afecta?" y "¿por qué existe este código?".

::: caso Ambulancias de Londres, 1992
El 26 de octubre de 1992 el servicio de ambulancias de Londres puso en marcha un sistema para asignar vehículos por computador. Hubo grandes demoras y pocos días después el sistema dejó de funcionar.

La investigación oficial encontró que se puso en uso estando incompleto, y que la dirección no atendió las advertencias de consultores ni las opiniones de su propio personal. **Quienes conocían el trabajo diario no fueron escuchados**, y ellos eran la mejor fuente de requisitos.
:::

=== práctica ===
?1 opcion: ¿Qué parte de una historia de usuario ayuda a encontrar una solución mejor?
- El "como", porque dice quién paga
- El "quiero", porque fija la pantalla
* El "para", porque explica el motivo
- El título, porque la resume
! Si sabes que el motivo es no olvidar la cita, puedes proponer un aviso, un calendario o las dos cosas.

?2 ordenar: Ordena las partes de un criterio de aceptación en Gherkin.
1. Dado que hay dos productos en el carrito
2. Cuando elimino uno
3. Entonces el total se actualiza
! Primero la situación, luego la acción y al final el resultado que se puede comprobar.

?3 completar: En INVEST, la T indica que la historia debe ser ___.
= Comprobable | testable | verificable
~ En inglés es *testable*.
! Si nadie sabe cómo comprobarla, tampoco sabrá cuándo está terminada.

?4 clasificar: Una app de domicilios sale en un mes. Clasifica con MoSCoW.
# Must: Hacer un pedido | Pagar el pedido
# Could: Cambiar el color del perfil | Compartir el pedido en redes
# Won't: Entregas con dron
! Sin pedido ni pago no hay producto. Los drones se anotan como "esta vez no" para cerrar la discusión.

?5 opcion: La historia "Como usuario quiero que el sistema funcione bien" falla sobre todo porque…
- Es demasiado pequeña
- Depende de otras historias
* No se puede estimar ni comprobar
- No usa el formato Dado, Cuando, Entonces
! "Funcione bien" no dice qué hacer ni cómo saber que ya está. Hay que partirla en necesidades concretas.

?6 conectar: Une cada letra de INVEST con su pregunta.
- I => ¿Se puede hacer sin esperar a otra historia?
- V => ¿Le sirve a alguien?
- S => ¿Cabe en una iteración?
- T => ¿Sabremos comprobar que está lista?
! Faltan la N, ¿se puede conversar?, y la E, ¿podemos estimarla?

?7 completar: Seguir un requisito hasta su diseño, su código y sus pruebas se llama ___.
= Trazabilidad
~ Viene de *trazar* o seguir el rastro.
! Cuando cambia una ley o una regla del negocio, la trazabilidad dice qué partes hay que tocar.

?8 opcion: ¿Qué lección sobre requisitos deja el caso de las ambulancias de Londres?
- Que un sistema crítico no debe usar computadores
- Que conviene contratar al proveedor más barato
* Que hay que escuchar a quienes hacen el trabajo antes de reemplazarlo
- Que los requisitos deben fijarse sin consultar para no perder tiempo
! La investigación señaló que se ignoraron advertencias y opiniones del personal. Observar y escuchar es parte del trabajo de requisitos.
