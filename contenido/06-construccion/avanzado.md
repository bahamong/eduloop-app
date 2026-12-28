---
titulo: Refactorizar e integrar sin miedo
resumen: Deuda técnica, complejidad, integración continua y manejo de errores.
fuentes: [fowler, ci, mccabe, heartbleed]
---
## Refactorizar

Refactorizar es cambiar la estructura del código **sin cambiar lo que hace**. No es reescribir ni agregar funciones. Son pasos pequeños: cambiar un nombre, extraer una función, quitar una copia.

La condición es tener **pruebas** que avisen si algo se rompió. Sin ellas no es refactorizar, es apostar.

## Olores y deuda técnica

Un **olor** es una señal de que algo anda mal: una función de 300 líneas, siete parámetros, el mismo `if` repetido por todas partes.

La **deuda técnica** es el trabajo extra que dejas para después cuando eliges la solución rápida. Como toda deuda, puede tener sentido si se decide a propósito y se paga. Si nadie la anota, los intereses se cobran en cada cambio.

## Medir la complejidad

La **complejidad ciclomática**, de Thomas McCabe, cuenta los caminos independientes de una función. Una forma simple de calcularla: **decisiones + 1**.

```
función envio(peso, exprés)
  si peso > 20  → rechazar     (1)
  si exprés     → cobrar 15    (2)
  si peso > 5   → cobrar 10    (3)
  cobrar 5
```

Tiene 3 decisiones, así que su complejidad es 4. También es el número de pruebas que hacen falta para recorrer cada camino independiente.

## Integración continua

Integrar es unir tu trabajo con el de los demás. Si se hace cada mes, duele. La **integración continua** propone hacerlo **al menos una vez al día**, y que en cada cambio una máquina compile y corra las pruebas. Si algo falla, arreglarlo es lo primero.

::: caso Heartbleed, 2014
OpenSSL protege buena parte de las conexiones de Internet. Una función recibía un mensaje y su longitud, y devolvía esa misma cantidad de datos. **No comprobaba que la longitud fuera cierta.** Bastaba mentir para recibir hasta 64 KB de la memoria del servidor, con posibles claves y contraseñas.

El arreglo de la versión 1.0.1g consistió en comprobar los límites. **Nunca confíes en un dato que llega de afuera.**
:::

=== práctica ===
?1 opcion: ¿Cuál de estas acciones es refactorizar?
- Agregar el pago con transferencia
- Corregir un total mal calculado
* Extraer una función de otra muy larga sin cambiar el resultado
- Reescribir la aplicación en otro lenguaje
! Refactorizar mejora la forma y deja igual el comportamiento. Las pruebas siguen pasando sin tocarlas.

?2 calcular: Una función tiene 2 `if` y 1 ciclo `while`, sin más decisiones. ¿Cuál es su complejidad ciclomática?
= 4
~ Decisiones más uno. Un ciclo también es una decisión.
! 3 decisiones + 1 = 4 caminos independientes.

?3 completar: El trabajo extra que se deja para después por elegir la solución rápida se llama deuda ___.
= Técnica
~ Es una comparación con el dinero, aplicada al código.
! Anotarla en la lista de trabajo es la diferencia entre una decisión y un olvido.

?4 ordenar: Ordena los pasos para refactorizar con seguridad.
1. Comprobar que las pruebas pasan
2. Hacer un cambio pequeño
3. Correr las pruebas otra vez
4. Guardar un commit
! Los pasos pequeños permiten volver atrás enseguida si algo deja de funcionar.

?5 opcion: ¿Qué error permitió Heartbleed?
- Una contraseña escrita en el código
- Un algoritmo de cifrado antiguo
* No comprobar la longitud que enviaba la otra parte
- Un servidor que llevaba varios años sin actualizarse
! El programa creyó un dato que llegaba de afuera y leyó memoria que no debía.

?6 clasificar: ¿Es un olor del código o una buena práctica?
# Olor: Una función de 300 líneas | El mismo if copiado en ocho lugares | Siete parámetros seguidos
# Buena práctica: Validar los datos que llegan de afuera | Integrar cada día
! Un olor no siempre es un error, pero indica dónde mirar primero.

?7 opcion: El equipo une su trabajo una vez al mes y cada unión toma tres días. ¿Qué propone la integración continua?
- Unir cada tres meses para sufrir menos veces
- Que una sola persona experta se encargue de hacer todas las uniones del equipo
* Unir pasos pequeños al menos una vez al día, con pruebas automáticas
- Dejar de usar ramas para siempre
! Las diferencias pequeñas casi nunca chocan. Y si algo falla, solo hay que mirar los cambios de hoy.

?8 calcular: Una función tiene complejidad ciclomática 7. ¿Cuántas decisiones contiene?
= 6 decisiones
~ Usa la misma regla al revés.
! 7 − 1 = 6. Si el número sigue creciendo, conviene partir la función.
