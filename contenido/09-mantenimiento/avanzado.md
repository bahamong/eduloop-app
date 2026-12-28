---
titulo: Código heredado y dependencias
resumen: Cambiar lo que nadie se atreve a tocar y cuidar lo que otros escribieron.
fuentes: [lehman, feathers, log4j]
---
## Las leyes de Lehman

Meir Lehman estudió durante años cómo evolucionan los programas grandes. Dos de sus leyes explican mucho:

- **Cambio continuo:** un sistema que se usa debe adaptarse, o cada vez servirá menos.
- **Complejidad creciente:** al cambiarlo se vuelve más complejo, a menos que se trabaje para evitarlo.

No basta con agregar: hay que dedicar tiempo a ordenar.

## Código heredado

Michael Feathers lo define de una forma práctica: es **código sin pruebas**. No importa si tiene veinte años o dos semanas. Da miedo cambiarlo porque nadie sabe qué se puede romper.

Para tocarlo con seguridad:

1. Encontrar el punto que hay que cambiar.
2. Escribir **pruebas de caracterización**: anotan lo que el código hace **hoy**, esté bien o mal.
3. Hacer el cambio en pasos pequeños.
4. Dejar esa parte un poco mejor de como estaba.

## Reemplazar por partes

Reescribir todo de cero es tentador y arriesgado: durante meses hay dos sistemas y ninguna mejora visible. El patrón **higuera estranguladora** propone lo contrario: poner lo nuevo alrededor de lo viejo, mover una función a la vez y apagar lo antiguo cuando quede vacío.

## Las dependencias también son tuyas

Un proyecto pequeño puede traer cientos de paquetes de otras personas. Sus fallos pasan a ser tus fallos.

- Fija las versiones y guarda el archivo que las registra (*lockfile*).
- Recibe avisos de seguridad y actualiza seguido, de a poco.
- Ten una lista de lo que usas: un **SBOM** o lista de materiales.

::: caso Log4Shell, 2021
En diciembre de 2021 se publicó una falla crítica en Log4j, una biblioteca de Java para escribir registros. Un texto preparado podía hacer que el servidor **ejecutara código ajeno**. Estaba dentro de una enorme cantidad de programas, y a menudo como dependencia de otra dependencia.

Muchos equipos tardaron en responder a una pregunta básica: **«¿nosotros la usamos?»**. Además, el primer arreglo, la versión 2.15.0, resultó incompleto en algunas configuraciones y hubo que actualizar otra vez.
:::

=== práctica ===
?1 opcion: ¿Cómo define Michael Feathers el código heredado?
- Código con más de diez años
- Código escrito en un lenguaje antiguo
* Código sin pruebas
- Código de alguien que ya no trabaja ahí
! Con esa definición, código escrito ayer ya puede ser heredado. También dice cómo salir: agregar pruebas.

?2 ordenar: Ordena los pasos para cambiar código heredado.
1. Encontrar el punto que hay que cambiar
2. Escribir pruebas de lo que hace hoy
3. Hacer el cambio en pasos pequeños
4. Dejar esa parte un poco mejor
! Las pruebas van antes del cambio. Después ya no sabrías si el comportamiento era así desde el principio.

?3 conectar: Une cada idea con su autor o su origen.
- Leyes de la evolución del software => Meir Lehman
- Código sin pruebas => Michael Feathers
- MAYOR.MENOR.PARCHE => Versionado semántico
! Las tres ayudan a hablar del mantenimiento con precisión y no solo con quejas.

?4 completar: Según Lehman, al cambiar un programa crece su ___ si nadie trabaja para evitarlo.
= Complejidad
~ Es lo contrario de la simplicidad.
! Por eso ordenar el código es parte del trabajo y no un lujo.

?5 opcion: ¿Qué hizo tan difícil responder a Log4Shell?
- Que la biblioteca era de pago
- Que nadie publicó una corrección durante varios meses
* Que muchos equipos no sabían si la usaban
- Que solo afectaba a los celulares
! La biblioteca venía escondida dentro de otras dependencias. Una lista actualizada de componentes convierte días de búsqueda en una consulta de minutos.

?6 clasificar: ¿Reemplazo por partes o reescritura total?
# Por partes: Mover una función a la vez | Lo viejo sigue atendiendo mientras tanto
# Reescritura total: Meses sin mejoras visibles | Todo cambia el mismo día
! El reemplazo por partes permite detenerse en cualquier momento y conservar lo ganado.

?7 completar: Las pruebas que anotan lo que el código hace hoy, esté bien o mal, se llaman pruebas de ___.
= Caracterización
~ Describen el carácter actual del código.
! No dicen si el comportamiento es correcto. Avisan si cambió sin querer.

?8 opcion: Un proyecto lleva tres años sin actualizar sus dependencias. ¿Qué estrategia es más segura?
- Actualizar todo el mismo día y publicar
- No tocarlas, porque hoy funcionan
* Actualizar de a pocas, corriendo las pruebas cada vez
- Copiar el código de las dependencias dentro del proyecto
! Si algo falla sabrás qué paquete fue. Después conviene hacerlo cada mes para que no vuelva a acumularse.
