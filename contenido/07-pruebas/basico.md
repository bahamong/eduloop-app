---
titulo: Probar con intención
resumen: Qué puede y qué no puede demostrar una prueba, y en qué niveles se prueba.
fuentes: [istqb, swebok]
---
Probar no es demostrar que el programa funciona. Es **buscar dónde falla**. Una prueba que encuentra un error hoy evita que lo encuentre una persona mañana.

## Error, defecto y fallo

En el habla diario se mezclan, pero son tres cosas:

- **Error:** la equivocación de una persona. *Alguien escribió `>` en lugar de `>=`.*
- **Defecto:** lo que esa equivocación dejó en el código. También se le dice *bug*.
- **Fallo:** lo que se ve cuando el defecto se ejecuta. *A la persona de 18 años no la dejan entrar.*

## Lo que hay que saber antes de probar

El programa de estudio de ISTQB resume siete principios. Cuatro de ellos cambian la forma de trabajar:

- Las pruebas muestran que **hay** defectos, no que no los hay.
- Probarlo todo es **imposible**: hay que elegir.
- Probar **temprano** ahorra tiempo y dinero.
- Los defectos se **agrupan**: donde apareció uno suele haber más.

## Niveles de prueba

| Nivel | Qué prueba |
|---|---|
| Unidad | Una función o clase, aislada |
| Integración | Que las piezas se entienden entre sí |
| Sistema | La aplicación completa |
| Aceptación | Que sirve a quien la pidió |

::: diagrama piramide
Muchas pruebas de unidad, rápidas y baratas; pocas de la aplicación completa, lentas y más frágiles.
:::

## Regresión

Cuando cambias algo, puede romperse otra cosa que ya funcionaba. Volver a pasar las pruebas anteriores se llama **prueba de regresión**. Hacerlo a mano cansa; por eso se automatiza.

=== práctica ===
?1 conectar: Una persona escribió `>` en lugar de `>=`. Une cada término con su ejemplo.
- Error => La persona se confundió al escribir
- Defecto => El `>` que quedó en el código
- Fallo => A alguien de 18 años no lo dejan entrar
! Un defecto puede pasar años sin causar fallos, hasta que alguien usa justo ese caso.

?2 opcion: Todas las pruebas pasan. ¿Qué se puede afirmar?
- Que el programa no tiene defectos
* Que esos casos funcionan; puede haber defectos en otros
- Que ya no hace falta probar más
- Que el código está bien diseñado y se puede publicar hoy mismo
! Las pruebas muestran la presencia de defectos, nunca su ausencia.

?3 ordenar: Ordena los niveles de prueba, de la pieza más pequeña a la visión del cliente.
1. Unidad
2. Integración
3. Sistema
4. Aceptación
! Cuanto más arriba, más se parece a un uso real, pero más lenta es la prueba y más cuesta saber qué falló.

?4 completar: Volver a probar lo que ya funcionaba después de un cambio se llama prueba de ___.
= Regresión
~ Busca que el programa no retroceda.
! Es la mejor razón para automatizar: se repite con cada cambio.

?5 clasificar: ¿En qué nivel está cada prueba?
# Unidad: Que `sumarIva(100)` devuelva 119 | Que una fecha vacía dé error
# Integración: Que el pedido quede guardado en la base de datos | Que el módulo de pagos entienda la respuesta del banco
# Aceptación: Que la dueña de la tienda pueda cerrar la caja del día
! Si solo participa una pieza, es de unidad. Si participan dos que se hablan, es de integración.

?6 opcion: ¿Por qué la pirámide tiene más pruebas de unidad?
- Porque son las únicas que encuentran los defectos importantes
* Porque son rápidas y señalan con precisión qué falló
- Porque el cliente las pide
- Porque no hace falta mantenerlas
! Una prueba de unidad tarda milisegundos y apunta a una función. Una de toda la aplicación tarda segundos y puede fallar por muchas causas.

?7 opcion: En el módulo de facturas aparecieron cinco defectos esta semana. ¿Qué sugiere el principio de agrupación?
- Que ya se encontraron todos los de ese módulo
- Que hay que probar los otros módulos
* Que conviene probar más ese mismo módulo
- Que hay que cambiar de equipo
! Los defectos no se reparten por igual: donde hubo varios es más probable encontrar otros.

?8 completar: La prueba que comprueba si el software le sirve a quien lo pidió es la de ___.
= Aceptación
~ Al final, el cliente dice "sí, lo recibo".
! Se basa en los criterios de aceptación de los requisitos. Por eso conviene escribirlos desde el principio.
