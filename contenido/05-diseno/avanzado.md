---
titulo: SOLID, patrones y arquitectura
resumen: Principios para que el código acepte cambios, y cómo comparar arquitecturas.
fuentes: [martin, gof, mco, swebok]
---
## SOLID

Cinco principios para el diseño orientado a objetos, difundidos por Robert C. Martin:

| Letra | Principio | En pocas palabras |
|---|---|---|
| S | Responsabilidad única | Una clase, una razón para cambiar |
| O | Abierto y cerrado | Se amplía sin modificar lo que ya funciona |
| L | Sustitución de Liskov | Una subclase puede reemplazar a su clase base sin sorpresas |
| I | Segregación de interfaces | Mejor varias interfaces pequeñas que una enorme |
| D | Inversión de dependencias | Depender de abstracciones, no de detalles |

Un ejemplo de la D: si `Pedido` recibe "algo que sabe cobrar" en lugar de crear por dentro una tarjeta concreta, mañana se agrega otro medio de pago sin tocar `Pedido`. Y en las pruebas se usa uno falso.

## Patrones de diseño

Son soluciones con nombre para problemas que se repiten. El libro clásico, de 1994, reúne 23 en tres familias:

- **Creacionales:** cómo se crean los objetos. *Factory Method*, *Builder*, *Singleton*.
- **Estructurales:** cómo se componen. *Adapter*, *Decorator*, *Facade*.
- **De comportamiento:** cómo colaboran. *Observer*, *Strategy*, *State*.

Un patrón se usa cuando el problema aparece. Ponerlos "por si acaso" solo agrega piezas.

## Elegir una arquitectura

| | Monolito modular | Microservicios |
|---|---|---|
| Se despliega | Todo junto | Cada servicio por separado |
| Conviene con | Un equipo pequeño o un producto nuevo | Varios equipos que necesitan independencia |
| Costo | Escalar solo una parte es difícil | Redes, monitoreo y fallos parciales |

Toda decisión de arquitectura cambia unas ventajas por otras. Por eso conviene anotarla en un **ADR** (*architecture decision record*): el contexto, lo que se decidió y sus consecuencias.

::: caso Mars Climate Orbiter, 1999
La sonda de la NASA se perdió al llegar a Marte. Un programa en tierra entregaba el impulso de los propulsores en **libras-fuerza segundo** (lbf·s); el que recibía los datos esperaba **newtons segundo** (N·s), como decía la especificación de la interfaz.

Cada pieza funcionaba por separado. Falló el acuerdo entre las dos. **Una interfaz es un contrato**: unidades, formatos y límites se escriben y se prueban.
:::

=== práctica ===
?1 conectar: Une cada letra de SOLID con su idea.
- S => Una sola razón para cambiar
- O => Ampliar sin modificar lo que funciona
- I => Varias interfaces pequeñas
- D => Depender de abstracciones
! La que falta es la L: una subclase debe poder usarse donde se usa su clase base.

?2 opcion: ¿Qué falló en la Mars Climate Orbiter?
- El cohete no tenía combustible suficiente
- Un sensor se dañó durante el viaje
* Dos programas intercambiaban el impulso en unidades distintas
- La sonda recibió órdenes de otra misión
! La especificación pedía newtons segundo (N·s) y un programa entregaba libras-fuerza segundo (lbf·s).

?3 clasificar: ¿A qué familia pertenece cada patrón?
# Creacional: Builder | Factory Method
# Estructural: Adapter | Facade
# De comportamiento: Observer | Strategy
! Crear, componer y colaborar: esas son las tres familias.

?4 completar: Un documento corto con el contexto, la decisión y sus consecuencias se conoce por la sigla ___.
= ADR | architecture decision record
~ *Architecture decision record*.
! Cuando alguien pregunte dentro de un año "¿por qué lo hicieron así?", el ADR responde.

?5 opcion: Una clase `Reporte` consulta datos, calcula totales y envía correos. ¿Qué principio incumple primero?
* Responsabilidad única
- Sustitución de Liskov
- Segregación de interfaces
- Abierto y cerrado
! Tiene tres razones para cambiar: la consulta, el cálculo y el envío. Conviene separarlas.

?6 opcion: Tres personas empiezan un producto nuevo. ¿Qué arquitectura es más razonable?
- Microservicios, para estar listos si crece
* Un monolito modular, con límites claros por dentro
- Un servicio por cada pantalla
- Da igual: la arquitectura no afecta a un equipo pequeño
! Con módulos bien separados se puede partir después, cuando haya una razón. Los microservicios cobran su costo desde el primer día.

?7 completar: El patrón que permite cambiar un algoritmo por otro mientras el programa funciona se llama ___.
= Strategy | estrategia
~ En español sería *estrategia*.
! Por ejemplo, calcular el envío normal o el exprés con la misma interfaz.

?8 opcion: ¿Cuándo conviene usar un patrón de diseño?
- Siempre que el proyecto sea orientado a objetos
- Cuando el código se ve demasiado simple
* Cuando aparece el problema que el patrón resuelve
- Antes de conocer los requisitos
! Un patrón sin su problema es complejidad gratis.
